"""Business logic, independent of HTTP. Each function enforces its own invariants."""
from __future__ import annotations

import csv
import hashlib
import json
import uuid
from datetime import date, timedelta
from pathlib import Path

from . import ai, db, economics, rules

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


class DomainError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def _id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


# ---------- onboarding + Dukaan Passport ----------
def create_merchant_with_passport(shop_name, owner_name, language, shop_age_months, stock_band, device_id) -> dict:
    try:
        rules.check_eligibility(stock_band, shop_age_months, bool(device_id))
    except rules.NotEligible as e:
        raise DomainError(str(e), 422)
    mid, pid, ts = _id("mer"), _id("pas"), db.now()
    with db.conn() as c:
        c.execute("INSERT INTO merchants VALUES(?,?,?,?,?,?)",
                  (mid, shop_name, owner_name, language, shop_age_months, ts))
        c.execute("INSERT INTO passports VALUES(?,?,?,?,?,?,?)",
                  (pid, mid, 1, shop_name, stock_band, device_id, ts))
    db.audit(mid, "passport_created", {"passport_id": pid, "stock_band": stock_band})
    return get_passport(mid)


def get_passport(merchant_id: str) -> dict:
    with db.conn() as c:
        row = c.execute("SELECT * FROM passports WHERE merchant_id=? ORDER BY version DESC LIMIT 1",
                        (merchant_id,)).fetchone()
        if not row:
            raise DomainError("Merchant not found", 404)
        m = c.execute("SELECT * FROM merchants WHERE id=?", (merchant_id,)).fetchone()
    return {**dict(row), "owner_name": m["owner_name"], "language": m["language"]}


def update_passport(merchant_id: str, stock_band: str | None, device_id: str | None) -> dict:
    cur = get_passport(merchant_id)
    band = stock_band or cur["stock_band"]
    dev = device_id or cur["device_id"]
    with db.conn() as c:
        c.execute("INSERT INTO passports VALUES(?,?,?,?,?,?,?)",
                  (_id("pas"), merchant_id, cur["version"] + 1, cur["shop_name"], band, dev, db.now()))
    db.audit(merchant_id, "passport_updated", {"stock_band": band, "device_id": dev})
    return get_passport(merchant_id)


# ---------- offer + consent gate ----------
def get_offer(merchant_id: str) -> dict:
    return rules.build_offer(get_passport(merchant_id)["stock_band"])


def offer_suppression(merchant_id: str) -> dict:
    get_passport(merchant_id)
    limit = rules.RULES.get("nudges", {}).get("max_ignored_offers_before_suppression", 2)
    with db.conn() as c:
        row = c.execute(
            "SELECT COUNT(*) AS cnt FROM audit WHERE merchant_id=? AND event='offer_dismissed'",
            (merchant_id,),
        ).fetchone()
    count = int(row["cnt"]) if row else 0
    suppressed = count >= limit
    return {
        "dismissal_count": count,
        "suppressed": suppressed,
        "note": "Proactive prompts suppressed after 2 ignored offers. Voluntary opt-in remains open." if suppressed else None,
    }


def dismiss_offer(merchant_id: str) -> dict:
    get_passport(merchant_id)
    db.audit(merchant_id, "offer_dismissed", {"reason": "merchant_ignored_prompt"})
    return offer_suppression(merchant_id)


def record_consent(merchant_id: str, kind: str, granted: bool, detail: dict | None = None) -> dict:
    if kind not in {"policy_terms", "settlement_data"}:
        raise DomainError("Unknown consent kind", 422)
    get_passport(merchant_id)
    cid = _id("con")
    with db.conn() as c:
        c.execute("INSERT INTO consents VALUES(?,?,?,?,?,?)",
                  (cid, merchant_id, kind, int(granted), json.dumps(detail or {}), db.now()))
    db.audit(merchant_id, f"consent_{kind}_{'granted' if granted else 'withdrawn'}", detail)
    return {"id": cid, "kind": kind, "granted": granted}


def has_consent(merchant_id: str, kind: str) -> bool:
    """Latest record wins, so withdrawal takes effect immediately."""
    with db.conn() as c:
        row = c.execute("SELECT granted FROM consents WHERE merchant_id=? AND kind=? ORDER BY rowid DESC LIMIT 1",
                        (merchant_id, kind)).fetchone()
    return bool(row and row["granted"])


def active_policy(merchant_id: str) -> dict | None:
    with db.conn() as c:
        row = c.execute("SELECT * FROM policies WHERE merchant_id=? AND status='active' ORDER BY rowid DESC LIMIT 1",
                        (merchant_id,)).fetchone()
    return dict(row) if row else None


def opt_in(merchant_id: str, acknowledged_total_premium_inr: int) -> dict:
    """The merchant must have consented AND typed/confirmed the exact total premium. No silent deduction."""
    if not has_consent(merchant_id, "policy_terms"):
        raise DomainError("Policy terms consent is required before opting in", 403)
    passport = get_passport(merchant_id)
    offer = rules.build_offer(passport["stock_band"])
    if acknowledged_total_premium_inr != offer["total_premium_inr"]:
        raise DomainError("Total premium acknowledgement does not match the offer", 409)
    if active_policy(merchant_id):
        raise DomainError("An active policy already exists", 409)
    start = date.fromisoformat(offer["start_date"])
    pid = _id("pol")
    with db.conn() as c:
        c.execute("INSERT INTO policies VALUES(?,?,?,?,?,?,?,?,?,?,?)", (
            pid, merchant_id, passport["id"], "active", offer["daily_amount_inr"], offer["total_premium_inr"],
            offer["sum_insured_inr"], start.isoformat(), (start + timedelta(days=offer["cover_period_days"])).isoformat(),
            db.now(), None))
    db.audit(merchant_id, "policy_started", {"policy_id": pid, "total_premium_inr": offer["total_premium_inr"]})
    return active_policy(merchant_id)


def cancel_policy(merchant_id: str) -> dict:
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("No active policy", 404)
    with db.conn() as c:
        c.execute("UPDATE policies SET status='cancelled', cancelled_at=? WHERE id=?", (db.now(), pol["id"]))
    db.audit(merchant_id, "policy_cancelled", {"policy_id": pol["id"]})
    return {**pol, "status": "cancelled"}


# ---------- claims: voice -> FNOL -> mock insurer ----------
def draft_claim(merchant_id: str, transcript: str) -> dict:
    """AI-assisted draft. Passport pre-fills the fixed facts; the merchant must confirm before it is filed."""
    passport = get_passport(merchant_id)
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active policy is required to report a loss", 403)
    fnol, source = ai.extract_fnol(transcript)
    needs_review = fnol["confidence"] < rules.RULES["claims"]["review_threshold_confidence"] or any(
        fnol.get(f) in (None, "") for f in ("loss_type", "description", "estimated_loss_inr"))
    prefill = {"shop_name": passport["shop_name"], "stock_band": passport["stock_band"],
               "device_id": passport["device_id"], "policy_id": pol["id"], "sum_insured_inr": pol["sum_insured_inr"],
               "passport_version": passport["version"]}
    db.audit(merchant_id, "claim_drafted", {"source": source, "needs_review": needs_review})
    return {"prefill": prefill, "fnol": fnol, "source": source, "needs_review": needs_review}


def submit_claim(merchant_id: str, fnol: dict) -> dict:
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active policy is required", 403)
    required = rules.RULES["claims"]["fnl_required_fields"]
    clean = ai.sanitize_fnol(fnol)
    clean["loss_date"] = fnol.get("loss_date") or date.today().isoformat()
    missing = [f for f in required if clean.get(f) in (None, "")]
    if missing:
        raise DomainError(f"Missing required fields: {', '.join(missing)}", 422)
    cid = _id("clm")
    ref = "ACK-" + hashlib.sha1(cid.encode()).hexdigest()[:8].upper()   # mock insurer acknowledgement
    with db.conn() as c:
        c.execute("INSERT INTO claims VALUES(?,?,?,?,?,?,?)",
                  (cid, merchant_id, pol["id"], json.dumps(clean, ensure_ascii=False),
                   "acknowledged_by_insurer", ref, db.now()))
    db.audit(merchant_id, "claim_submitted", {"claim_id": cid, "insurer_ref": ref})
    result = {"claim_id": cid, "insurer_ref": ref, "status": "acknowledged_by_insurer",
              "message": "Your report reached the insurer. The insurer alone reviews and decides the claim.",
              "restart": None}
    if clean["loss_type"] in ("device_theft", "device_damage"):
        result["restart"] = start_restart(merchant_id, cid)
    return result


# ---------- restart: backup QR + replacement device ----------
def start_restart(merchant_id: str, claim_id: str | None = None) -> dict:
    passport = get_passport(merchant_id)
    tid = _id("tkt")
    detail = {"device_id": passport["device_id"], "eta_working_days": [2, 5],
              "eta_note": "Timing depends on Paytm service capacity in your area."}
    with db.conn() as c:
        c.execute("INSERT INTO tickets VALUES(?,?,?,?,?,?,?)",
                  (tid, merchant_id, claim_id, "device_replacement", "requested", json.dumps(detail), db.now()))
    db.audit(merchant_id, "restart_started", {"ticket_id": tid})
    return {"ticket_id": tid, "status": "requested", "backup_qr_payload": f"upi://pay?pa=zera.demo.{merchant_id}@paytm&pn={passport['shop_name']}&cu=INR",
            "backup_qr_note": "Demo QR. Show this at the counter to keep taking payments today.", **detail}


# ---------- activity band (needs settlement-data consent) ----------
def activity_band(merchant_id: str) -> dict:
    if not has_consent(merchant_id, "settlement_data"):
        return {"band": None, "reason": "Settlement-data consent not granted"}
    passport = get_passport(merchant_id)
    path = DATA_DIR / "settlements.csv"
    rows = []
    if path.exists():
        with open(path, encoding="utf-8") as f:
            rows = [r for r in csv.DictReader(f) if r["merchant_id"] == merchant_id]
    if rows:
        avg = sum(float(r["amount_inr"]) for r in rows) / len(rows)
        band = "low" if avg < 1500 else "mid" if avg < 5000 else "high"
        days_used = len(rows)
    else:
        defaults = {"low": 1150, "mid": 3250, "high": 7400}
        band = passport["stock_band"]
        avg = defaults[band]
        days_used = 30
    return {
        "band": band,
        "avg_daily_settlement_inr": round(avg),
        "days_used": days_used,
        "synthetic": True,
        "note": "A rough activity band for nudges only. It never changes your price or cover.",
    }


def settlement_series(merchant_id: str) -> dict:
    passport = get_passport(merchant_id)
    if not has_consent(merchant_id, "settlement_data"):
        return {"consented": False, "days": [], "reason": "Settlement-data consent not granted"}
    path = DATA_DIR / "settlements.csv"
    rows = []
    if path.exists():
        with open(path, encoding="utf-8") as f:
            rows = [r for r in csv.DictReader(f) if r["merchant_id"] == merchant_id]
    if rows:
        days = [
            {"date": r["date"], "amount_inr": int(float(r["amount_inr"])), "txn_count": int(r["txn_count"])}
            for r in rows
        ]
    else:
        base = {"low": 1150, "mid": 3250, "high": 7400}[passport["stock_band"]]
        today = date.today()
        days = [
            {
                "date": (today - timedelta(days=13 - i)).isoformat(),
                "amount_inr": base + ((i * 197) % 520) - 240,
                "txn_count": max(8, round(base / 140) + (i % 5) - 2),
            }
            for i in range(14)
        ]
    return {"consented": True, "synthetic": True, "days": days}


def seasonal_nudge(today: date | None = None) -> dict | None:
    today = today or date.today()
    if today.month in (10, 11):
        return {"season": "diwali", "message": "Festival stock is higher. Review your stock band."}
    if today.month in (6, 7, 8, 9):
        return {"season": "monsoon", "message": "Monsoon can damage stock. Check your cover."}
    return None


def get_audit(merchant_id: str, limit: int = 30) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute(
            "SELECT id, merchant_id, event, payload, created_at FROM audit WHERE merchant_id=? ORDER BY id DESC LIMIT ?",
            (merchant_id, limit),
        ).fetchall()
    return [
        {"id": r["id"], "merchant_id": r["merchant_id"], "event": r["event"],
         "payload": json.loads(r["payload"]), "created_at": r["created_at"]}
        for r in rows
    ]


def list_claims(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM claims WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return [{**dict(r), "fnol": json.loads(r["fnol"])} for r in rows]


def list_tickets(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM tickets WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return [{**dict(r), "detail": json.loads(r["detail"])} for r in rows]


def seed_demo_merchant() -> dict:
    mid = "mer_demo_sharma"
    with db.conn() as c:
        existing = c.execute("SELECT id FROM merchants WHERE id=?", (mid,)).fetchone()
    if existing:
        return get_passport(mid)
    pid, ts = "pas_demo_sharma_v1", db.now()
    with db.conn() as c:
        c.execute("INSERT INTO merchants VALUES(?,?,?,?,?,?)",
                  (mid, "Sharma Kirana & General Store", "Ramesh Sharma", "hi", 36, ts))
        c.execute("INSERT INTO passports VALUES(?,?,?,?,?,?,?)",
                  (pid, mid, 1, "Sharma Kirana & General Store", "mid", "SB-NSK-40821", ts))
    db.audit(mid, "passport_created", {"passport_id": pid, "stock_band": "mid", "seeded": True})
    return get_passport(mid)


def reset_demo() -> dict:
    db.reset_db()
    return seed_demo_merchant()


def get_pilot_data() -> dict:
    nums = economics.load_numbers()
    cohort_path = DATA_DIR / "pilot_cohort_synthetic.json"
    cohort = json.loads(cohort_path.read_text(encoding="utf-8"))
    return {"targets": nums["pilot"], "cohort": cohort}
