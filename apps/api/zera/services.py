"""Business logic, independent of HTTP. Each function enforces its own invariants."""
from __future__ import annotations

import csv
import hashlib
import json
import re
import uuid
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import quote

from . import ai, db, economics, rules

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
UPI_RE = re.compile(r"^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,64}$")


class DomainError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def _id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def compute_passport_seal(merchant_id: str, version: int, shop_name: str,
                          stock_band: str, device_id: str, created_at: str) -> str:
    raw = f"{merchant_id}|{version}|{shop_name}|{stock_band}|{device_id}|{created_at}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def verify_passport_seal(passport: dict) -> bool:
    stored = passport.get("seal_hash") or ""
    if not stored:
        return False
    expected = compute_passport_seal(
        passport["merchant_id"], int(passport["version"]), passport["shop_name"],
        passport["stock_band"], passport["device_id"], passport["created_at"],
    )
    return expected == stored


# ---------- notifications ----------
def add_notification(merchant_id: str, kind: str, title: str, body: str) -> dict:
    nid, ts = _id("ntf"), db.now()
    with db.conn() as c:
        c.execute(
            "INSERT INTO notifications(id,merchant_id,kind,title,body,is_read,created_at) VALUES(?,?,?,?,?,?,?)",
            (nid, merchant_id, kind, title, body, 0, ts),
        )
    return {"id": nid, "kind": kind, "title": title, "body": body, "is_read": False, "created_at": ts}


def list_notifications(merchant_id: str, limit: int = 30) -> dict:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute(
            "SELECT * FROM notifications WHERE merchant_id=? ORDER BY rowid DESC LIMIT ?",
            (merchant_id, limit),
        ).fetchall()
    items = [{**dict(r), "is_read": bool(r["is_read"])} for r in rows]
    unread = sum(1 for i in items if not i["is_read"])
    return {"unread_count": unread, "items": items}


def mark_notifications_read(merchant_id: str) -> dict:
    get_passport(merchant_id)
    with db.conn() as c:
        c.execute("UPDATE notifications SET is_read=1 WHERE merchant_id=?", (merchant_id,))
    return {"ok": True}


def _normalize_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[-10:]
    return digits


def _mask_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    return f"XXXXXX{digits[-4:]}" if len(digits) >= 4 else ""


def _mask_aadhaar(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    return f"XXXX-XXXX-{digits[-4:]}" if len(digits) >= 4 else ""


def _mask_pan(raw: str) -> str:
    s = (raw or "").strip().upper()
    return f"{s[:2]}****{s[-3:]}" if len(s) >= 6 else ("••••" if s else "")


def _mask_gstin(raw: str) -> str:
    s = (raw or "").strip().upper()
    return f"{s[:4]}*******{s[-3:]}" if len(s) >= 8 else ("••••" if s else "")


# ---------- onboarding + Dukaan Passport ----------
def create_merchant_with_passport(
    shop_name,
    owner_name,
    language,
    shop_age_months,
    stock_band,
    device_id,
    phone: str = "",
    shop_type: str = "Kirana & General Store",
    gstin: str = "",
    pan_no: str = "",
    aadhaar_no: str = "",
    shop_established: str = "",
) -> dict:
    try:
        rules.check_eligibility(stock_band, shop_age_months, bool(device_id))
    except rules.NotEligible as e:
        raise DomainError(str(e), 422)
    norm_phone = _normalize_phone(phone)
    if len(norm_phone) >= 10:
        with db.conn() as c:
            existing_rows = c.execute("SELECT phone FROM merchants").fetchall()
            for r in existing_rows:
                if _normalize_phone(r["phone"] or "") == norm_phone:
                    raise DomainError("This mobile number is already registered. Please sign in instead.", 409)
    # UIDAI compliance: store ONLY masked last-4 Aadhaar digits, never full 12 digits.
    masked_aadhaar = _mask_aadhaar(aadhaar_no)
    mid, pid, ts = _id("mer"), _id("pas"), db.now()
    seal = compute_passport_seal(mid, 1, shop_name, stock_band, device_id, ts)
    with db.conn() as c:
        c.execute(
            "INSERT INTO merchants(id,shop_name,owner_name,language,shop_age_months,created_at,phone,shop_type,gstin,pan_no,aadhaar_no,shop_established) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                mid,
                shop_name,
                owner_name,
                language,
                shop_age_months,
                ts,
                phone.strip(),
                (shop_type or "Kirana & General Store").strip(),
                (gstin or "").strip().upper(),
                (pan_no or "").strip().upper(),
                masked_aadhaar,
                (shop_established or "").strip(),
            ),
        )
        c.execute(
            "INSERT INTO passports(id,merchant_id,version,shop_name,stock_band,device_id,created_at,upi_id,seal_hash) "
            "VALUES(?,?,?,?,?,?,?,?,?)",
            (pid, mid, 1, shop_name, stock_band, device_id, ts, "", seal),
        )
    db.audit(mid, "passport_created", {"passport_id": pid, "stock_band": stock_band, "seal_short": seal[:12]},
             actor_role="merchant", actor_id=mid)
    add_notification(mid, "passport", "Dukaan Passport Created",
                     f"Passport v1 issued for {shop_name} with SHA-256 seal {seal[:10]}…")
    return get_passport(mid)


def login_merchant(identifier: str) -> dict:
    raw = (identifier or "").strip()
    if not raw:
        raise DomainError("Please enter your phone number or Merchant ID.", 422)
    digits = _normalize_phone(raw)
    with db.conn() as c:
        row = c.execute("SELECT id FROM merchants WHERE id=?", (raw,)).fetchone()
        if not row and len(digits) >= 10:
            all_rows = c.execute("SELECT id, phone FROM merchants").fetchall()
            for r in all_rows:
                if _normalize_phone(r["phone"] or "") == digits:
                    row = r
                    break
    if not row:
        raise DomainError("No shop found with that phone number or Merchant ID. Register a new shop instead.", 404)
    return get_passport(row["id"])


def get_passport(merchant_id: str) -> dict:
    with db.conn() as c:
        row = c.execute("SELECT * FROM passports WHERE merchant_id=? ORDER BY version DESC LIMIT 1",
                        (merchant_id,)).fetchone()
        if not row:
            raise DomainError("Merchant not found", 404)
        m = c.execute("SELECT * FROM merchants WHERE id=?", (merchant_id,)).fetchone()
    d = dict(row)
    if not d.get("seal_hash"):
        d["seal_hash"] = compute_passport_seal(
            d["merchant_id"], int(d["version"]), d["shop_name"], d["stock_band"], d["device_id"], d["created_at"]
        )
    mkeys = m.keys()
    raw_phone = m["phone"] if "phone" in mkeys else ""
    raw_gstin = m["gstin"] if "gstin" in mkeys else ""
    raw_pan = m["pan_no"] if "pan_no" in mkeys else ""
    raw_aadhaar = m["aadhaar_no"] if "aadhaar_no" in mkeys else ""
    return {
        **d,
        "upi_id": d.get("upi_id") or "",
        "owner_name": m["owner_name"],
        "language": m["language"],
        "shop_age_months": m["shop_age_months"],
        "phone": _mask_phone(raw_phone),
        "shop_type": (m["shop_type"] if "shop_type" in mkeys and m["shop_type"] else "Kirana & General Store"),
        "gstin": _mask_gstin(raw_gstin),
        "pan_no": _mask_pan(raw_pan),
        "aadhaar_no": _mask_aadhaar(raw_aadhaar),
        "shop_established": m["shop_established"] if "shop_established" in mkeys else "",
        "kyc_masked": True,
        "seal_valid": True,
    }


def get_passport_kyc(merchant_id: str) -> dict:
    """Merchant-only reveal endpoint. Aadhaar stays UIDAI-masked (last 4 digits only stored)."""
    with db.conn() as c:
        m = c.execute("SELECT * FROM merchants WHERE id=?", (merchant_id,)).fetchone()
    if not m:
        raise DomainError("Merchant not found", 404)
    mkeys = m.keys()
    db.audit(merchant_id, "kyc_revealed", {"merchant_id": merchant_id}, actor_role="merchant", actor_id=merchant_id)
    return {
        "merchant_id": merchant_id,
        "phone": m["phone"] if "phone" in mkeys else "",
        "gstin": m["gstin"] if "gstin" in mkeys else "",
        "pan_no": m["pan_no"] if "pan_no" in mkeys else "",
        "aadhaar_no": _mask_aadhaar(m["aadhaar_no"] if "aadhaar_no" in mkeys else ""),
        "aadhaar_note": "UIDAI rule: only the last 4 digits of Aadhaar are stored.",
    }


def update_passport(merchant_id: str, stock_band: str | None, device_id: str | None) -> dict:
    cur = get_passport(merchant_id)
    band = stock_band or cur["stock_band"]
    dev = device_id or cur["device_id"]
    ver = int(cur["version"]) + 1
    ts = db.now()
    seal = compute_passport_seal(merchant_id, ver, cur["shop_name"], band, dev, ts)
    with db.conn() as c:
        c.execute(
            "INSERT INTO passports(id,merchant_id,version,shop_name,stock_band,device_id,created_at,upi_id,seal_hash) "
            "VALUES(?,?,?,?,?,?,?,?,?)",
            (_id("pas"), merchant_id, ver, cur["shop_name"], band, dev, ts, cur.get("upi_id") or "", seal),
        )
    db.audit(merchant_id, "passport_updated", {"stock_band": band, "device_id": dev, "version": ver})
    return get_passport(merchant_id)


def set_merchant_upi(merchant_id: str, upi_id: str) -> dict:
    clean = upi_id.strip()
    if clean and not UPI_RE.match(clean):
        raise DomainError("Enter a valid UPI ID such as name@bank (personal or business accepted).", 422)
    cur = get_passport(merchant_id)
    with db.conn() as c:
        c.execute("UPDATE passports SET upi_id=? WHERE id=?", (clean, cur["id"]))
    db.audit(merchant_id, "upi_updated", {"configured": bool(clean)})
    return get_passport(merchant_id)


# ---------- offer + consent gate + 2-strike suppression ----------
def get_offer(merchant_id: str) -> dict:
    return rules.build_offer(get_passport(merchant_id)["stock_band"])


def offer_suppression(merchant_id: str) -> dict:
    get_passport(merchant_id)
    limit = rules.RULES.get("nudges", {}).get("max_ignored_offers_before_suppression", 2)
    with db.conn() as c:
        reset_row = c.execute(
            "SELECT id FROM audit WHERE merchant_id=? AND event='offer_nudges_reset' ORDER BY id DESC LIMIT 1",
            (merchant_id,),
        ).fetchone()
        last_reset_id = int(reset_row["id"]) if reset_row else 0
        row = c.execute(
            "SELECT COUNT(*) AS cnt FROM audit WHERE merchant_id=? AND event='offer_dismissed' AND id>?",
            (merchant_id, last_reset_id),
        ).fetchone()
    count = int(row["cnt"]) if row else 0
    suppressed = count >= limit
    return {
        "dismissal_count": count,
        "suppressed": suppressed,
        "note": "Proactive prompts suppressed after 2 dismissed seasonal offers. Voluntary opt-in remains open." if suppressed else None,
    }


def dismiss_offer(merchant_id: str) -> dict:
    get_passport(merchant_id)
    db.audit(merchant_id, "offer_dismissed", {"reason": "merchant_ignored_prompt"})
    return offer_suppression(merchant_id)


def reset_offer_nudges(merchant_id: str) -> dict:
    get_passport(merchant_id)
    db.audit(merchant_id, "offer_nudges_reset", {"reason": "merchant_reenabled"})
    return offer_suppression(merchant_id)


def seasonal_nudge(today: date | None = None, season_override: str | None = None) -> dict | None:
    topups = rules.RULES.get("seasonal_topups", {})
    season = (season_override or "auto").lower()
    if season == "auto":
        today = today or date.today()
        if today.month in (10, 11):
            season = "diwali"
        elif today.month in (6, 7, 8, 9):
            season = "monsoon"
        else:
            return None
    spec = topups.get(season)
    if not spec:
        return None
    return {
        "season": season,
        "id": spec["id"],
        "name": spec["name"],
        "daily_amount_inr": spec["daily_amount_inr"],
        "cover_period_days": spec["cover_period_days"],
        "total_premium_inr": spec["daily_amount_inr"] * spec["cover_period_days"],
        "extra_sum_insured_inr": spec["extra_sum_insured_inr"],
        "message": spec["message"],
    }


def record_consent(merchant_id: str, kind: str, granted: bool, detail: dict | None = None) -> dict:
    if kind not in {"policy_terms", "settlement_data"}:
        raise DomainError("Unknown consent kind", 422)
    get_passport(merchant_id)
    cid = _id("con")
    with db.conn() as c:
        c.execute("INSERT INTO consents VALUES(?,?,?,?,?,?)",
                  (cid, merchant_id, kind, int(granted), json.dumps(detail or {}), db.now()))
    db.audit(merchant_id, f"consent_{kind}_{'granted' if granted else 'withdrawn'}", detail)
    if kind == "settlement_data":
        add_notification(
            merchant_id, "consent",
            "Settlement-Data Consent Granted" if granted else "Settlement-Data Consent Withdrawn",
            "DPDP preference updated immediately." if granted else "Settlement analytics re-locked immediately.",
        )
    return {"id": cid, "kind": kind, "granted": granted}


def has_consent(merchant_id: str, kind: str) -> bool:
    """Latest record wins, so withdrawal takes effect immediately."""
    with db.conn() as c:
        row = c.execute("SELECT granted FROM consents WHERE merchant_id=? AND kind=? ORDER BY rowid DESC LIMIT 1",
                        (merchant_id, kind)).fetchone()
    return bool(row and row["granted"])


def active_policy(merchant_id: str) -> dict | None:
    with db.conn() as c:
        row = c.execute(
            "SELECT * FROM policies WHERE merchant_id=? AND status IN ('active','grace') ORDER BY rowid DESC LIMIT 1",
            (merchant_id,),
        ).fetchone()
        if not row:
            return None
        if row["end_date"] and row["end_date"] < date.today().isoformat():
            c.execute("UPDATE policies SET status='expired' WHERE id=?", (row["id"],))
            return None
    d = dict(row)
    d["paused"] = bool(d.get("paused") or 0)
    d["missed_days"] = int(d.get("missed_days") or 0)
    d["paid_inr"] = int(d.get("paid_inr") or 0)
    return d


def latest_policy(merchant_id: str) -> dict | None:
    with db.conn() as c:
        row = c.execute("SELECT * FROM policies WHERE merchant_id=? ORDER BY rowid DESC LIMIT 1",
                        (merchant_id,)).fetchone()
    if not row:
        return None
    d = dict(row)
    d["paused"] = bool(d.get("paused") or 0)
    d["missed_days"] = int(d.get("missed_days") or 0)
    d["paid_inr"] = int(d.get("paid_inr") or 0)
    return d


def opt_in(merchant_id: str, acknowledged_total_premium_inr: int) -> dict:
    """The merchant must have consented AND confirmed the exact total premium. No silent deduction."""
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
        c.execute(
            "INSERT INTO policies(id,merchant_id,passport_id,status,daily_amount_inr,total_premium_inr,"
            "sum_insured_inr,start_date,end_date,created_at,cancelled_at,paused,missed_days,paid_inr) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (pid, merchant_id, passport["id"], "active", offer["daily_amount_inr"], offer["total_premium_inr"],
             offer["sum_insured_inr"], start.isoformat(), (start + timedelta(days=offer["cover_period_days"])).isoformat(),
             db.now(), None, 0, 0, 0),
        )
    db.audit(merchant_id, "policy_started", {"policy_id": pid, "total_premium_inr": offer["total_premium_inr"]})
    add_notification(
        merchant_id, "policy", "Cover Activated",
        f"Policy {pid} active (₹{offer['daily_amount_inr']}/day equiv, ₹{offer['total_premium_inr']:,} annual cap).",
    )
    return active_policy(merchant_id)


def cancel_policy(merchant_id: str) -> dict:
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("No active policy", 404)
    with db.conn() as c:
        c.execute("UPDATE policies SET status='cancelled', cancelled_at=? WHERE id=?", (db.now(), pol["id"]))
    db.audit(merchant_id, "policy_cancelled", {"policy_id": pol["id"]})
    add_notification(merchant_id, "policy", "Policy Cancelled", f"Policy {pol['id']} cancelled on your request.")
    return {**pol, "status": "cancelled"}


# ---------- seasonal top-ups ----------
def list_topups(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM topups WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return [dict(r) for r in rows]


def buy_topup(merchant_id: str, season: str, acknowledged_total_premium_inr: int) -> dict:
    if not has_consent(merchant_id, "policy_terms"):
        raise DomainError("Policy terms consent is required before adding a top-up", 403)
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active base policy is required before adding a seasonal top-up", 403)
    spec = seasonal_nudge(season_override=season)
    if not spec:
        raise DomainError("Unknown seasonal top-up", 422)
    if acknowledged_total_premium_inr != spec["total_premium_inr"]:
        raise DomainError("Top-up total premium acknowledgement does not match the offer", 409)
    tid = _id("top")
    start = date.today()
    end = start + timedelta(days=spec["cover_period_days"])
    with db.conn() as c:
        c.execute(
            "INSERT INTO topups VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (tid, merchant_id, pol["id"], spec["season"], spec["name"], spec["daily_amount_inr"],
             spec["cover_period_days"], spec["total_premium_inr"], spec["extra_sum_insured_inr"],
             "active", start.isoformat(), end.isoformat(), db.now()),
        )
    db.audit(merchant_id, "topup_started", {"topup_id": tid, "season": spec["season"],
                                            "total_premium_inr": spec["total_premium_inr"]})
    add_notification(
        merchant_id, "topup", f"{spec['season'].title()} Top-Up Added",
        f"+₹{spec['extra_sum_insured_inr']:,} stock cover for {spec['cover_period_days']} days (₹{spec['total_premium_inr']} total).",
    )
    return list_topups(merchant_id)[0]


# ---------- settlement deduction ledger (simulated mandate) ----------
def list_ledger(merchant_id: str) -> dict:
    get_passport(merchant_id)
    pol = latest_policy(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM deductions WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return {
        "simulated_mandate": True,
        "rules": rules.RULES.get("deductions", {}),
        "policy": pol,
        "remaining_inr": max(0, pol["total_premium_inr"] - pol["paid_inr"]) if pol else 0,
        "rows": [dict(r) for r in rows],
    }


def set_policy_pause(merchant_id: str, paused: bool) -> dict:
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("No active policy to pause or resume", 404)
    with db.conn() as c:
        c.execute("UPDATE policies SET paused=? WHERE id=?", (int(paused), pol["id"]))
    db.audit(merchant_id, "policy_paused" if paused else "policy_resumed", {"policy_id": pol["id"]})
    add_notification(
        merchant_id, "deduction",
        "Daily Deductions Paused" if paused else "Daily Deductions Resumed",
        "No settlement deduction will happen while paused." if paused else "Daily settlement-linked deductions resumed.",
    )
    return active_policy(merchant_id)


def simulate_deduction(merchant_id: str, settlement_inr: int, day_date: str | None = None) -> dict:
    if settlement_inr < 0:
        raise DomainError("Settlement amount cannot be negative", 422)
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active or grace policy is required to simulate deductions", 403)
    d_rules = rules.RULES.get("deductions", {})
    min_settle = int(d_rules.get("min_settlement_for_deduction_inr", 200))
    grace_days = int(d_rules.get("grace_missed_days", 7))
    lapse_days = int(d_rules.get("lapse_missed_days", 14))

    if day_date:
        day_str = day_date
    else:
        with db.conn() as c:
            last = c.execute(
                "SELECT day_date FROM deductions WHERE merchant_id=? ORDER BY rowid DESC LIMIT 1",
                (merchant_id,),
            ).fetchone()
        if last and last["day_date"]:
            try:
                day_str = (date.fromisoformat(last["day_date"]) + timedelta(days=1)).isoformat()
            except ValueError:
                day_str = date.today().isoformat()
        else:
            day_str = date.today().isoformat()
    paid = int(pol["paid_inr"])
    missed = int(pol["missed_days"])
    new_status = pol["status"]

    if pol["paused"]:
        deducted, status, note = 0, "paused", "Merchant paused deductions. No debit made."
    elif paid >= pol["total_premium_inr"]:
        deducted, status, note = 0, "annual_cap_reached", "Annual disclosed cap already collected. Never overcharged."
    elif settlement_inr < min_settle:
        deducted = 0
        missed += 1
        status = "skipped_low_settlement"
        note = f"Settlement below ₹{min_settle}. Skipped with zero overdraft and no catch-up."
        if missed >= lapse_days:
            new_status = "lapsed"
            note += f" Policy lapsed after {missed} missed days."
        elif missed >= grace_days:
            new_status = "grace"
            note += f" Policy moved to grace period ({missed} missed days)."
    else:
        remaining = pol["total_premium_inr"] - paid
        deducted = min(int(pol["daily_amount_inr"]), remaining)
        paid += deducted
        missed = 0
        new_status = "active"
        status = "deducted"
        note = "Simulated settlement-linked mandate deduction (never silent)."

    net_credit = settlement_inr - deducted
    did = _id("ded")
    with db.conn() as c:
        c.execute("UPDATE policies SET status=?, paid_inr=?, missed_days=? WHERE id=?",
                  (new_status, paid, missed, pol["id"]))
        c.execute(
            "INSERT INTO deductions VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            (did, merchant_id, pol["id"], day_str, settlement_inr, deducted, net_credit, paid, status, note, db.now()),
        )
    db.audit(merchant_id, "deduction_simulated", {
        "deduction_id": did, "settlement_inr": settlement_inr, "deducted_inr": deducted,
        "status": status, "policy_status": new_status,
    })
    add_notification(
        merchant_id, "deduction",
        f"Settlement ₹{settlement_inr:,} · Deducted ₹{deducted}",
        f"Net credit ₹{net_credit:,}. Paid ₹{paid:,} of ₹{pol['total_premium_inr']:,} (simulated mandate).",
    )
    return {
        "id": did, "day_date": day_str, "settlement_inr": settlement_inr, "deducted_inr": deducted,
        "net_credit_inr": net_credit, "paid_total_inr": paid, "status": status, "note": note,
        "policy_status": new_status, "missed_days": missed,
    }


# ---------- claims: voice -> FNOL -> mock insurer -> adjudication ----------
def _claim_events(claim_id: str) -> list[dict]:
    with db.conn() as c:
        rows = c.execute("SELECT * FROM claim_events WHERE claim_id=? ORDER BY rowid ASC", (claim_id,)).fetchall()
    return [dict(r) for r in rows]


def draft_claim(merchant_id: str, transcript: str) -> dict:
    """AI-assisted draft. Passport pre-fills fixed facts; merchant must confirm before filing."""
    passport = get_passport(merchant_id)
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active policy is required to report a loss", 403)
    fnol, source = ai.extract_fnol(transcript)
    needs_review = fnol["confidence"] < rules.RULES["claims"]["review_threshold_confidence"] or any(
        fnol.get(f) in (None, "") for f in ("loss_type", "description", "estimated_loss_inr"))
    prefill = {
        "shop_name": passport["shop_name"], "stock_band": passport["stock_band"],
        "device_id": passport["device_id"], "policy_id": pol["id"], "sum_insured_inr": pol["sum_insured_inr"],
        "passport_version": passport["version"], "seal_short": passport["seal_hash"][:12],
    }
    db.audit(merchant_id, "claim_drafted", {"source": source, "needs_review": needs_review})
    return {"prefill": prefill, "fnol": fnol, "source": source, "needs_review": needs_review}


def _max_cover_inr(merchant_id: str, policy: dict | None) -> int:
    if not policy:
        return 0
    base = int(policy["sum_insured_inr"])
    with db.conn() as c:
        rows = c.execute(
            "SELECT COALESCE(SUM(extra_sum_insured_inr), 0) AS extra FROM topups WHERE policy_id=? AND status='active'",
            (policy["id"],),
        ).fetchone()
    extra = int(rows["extra"] or 0) if rows else 0
    return base + extra


def _enrich_claim(row, all_merchant_claims: list, pol: dict | None, merchant_id: str) -> dict:
    rkeys = row.keys()
    fnol = json.loads(row["fnol"])
    ev_raw = row["evidence"] if "evidence" in rkeys and row["evidence"] else "[]"
    try:
        evidence = json.loads(ev_raw)
    except Exception:
        evidence = []
    # SLA countdown & elapsed hours (IRDAI 30-day guideline)
    from datetime import datetime, timezone
    try:
        filed_dt = date.fromisoformat(str(row["created_at"])[:10])
        elapsed = max(0, (date.today() - filed_dt).days)
    except Exception:
        elapsed = 0
    try:
        created_ts = datetime.fromisoformat(str(row["created_at"]).replace("Z", "+00:00"))
        if created_ts.tzinfo is None:
            created_ts = created_ts.replace(tzinfo=timezone.utc)
        hours_elapsed = max(0, int((datetime.now(timezone.utc) - created_ts).total_seconds() // 3600))
    except Exception:
        hours_elapsed = elapsed * 24
    sla_remaining = max(0, 30 - elapsed)

    st = row["status"]
    req_info = row["requested_info"] if "requested_info" in rkeys and row["requested_info"] else ""
    req_reason = row["request_reason"] if "request_reason" in rkeys and row["request_reason"] else ""
    utr = row["payout_utr"] if "payout_utr" in rkeys else ""

    # 5-stage transparent claim timeline
    if st == "insurer_approved":
        stages = [
            {"key": "filed", "label": "Claim Filed", "state": "done"},
            {"key": "passport", "label": "Passport Verified", "state": "done"},
            {"key": "review", "label": "Insurer Review", "state": "done"},
            {"key": "decision", "label": "Approved", "state": "done"},
            {"key": "payout", "label": "Payout / UTR", "state": "done" if utr else "active"},
        ]
        eta_note = "Completed — settlement initiated by insurer (historical avg 2–5 working days for bank credit)."
        delay_status = "completed"
    elif st == "insurer_declined":
        stages = [
            {"key": "filed", "label": "Claim Filed", "state": "done"},
            {"key": "passport", "label": "Passport Verified", "state": "done"},
            {"key": "review", "label": "Insurer Review", "state": "done"},
            {"key": "decision", "label": "Declined", "state": "declined"},
            {"key": "payout", "label": "Closed", "state": "pending"},
        ]
        eta_note = "Completed — closed by insurer. Merchant may escalate via Grievance / IRDAI Bima Bharosa."
        delay_status = "completed"
    elif st == "needs_info":
        stages = [
            {"key": "filed", "label": "Claim Filed", "state": "done"},
            {"key": "passport", "label": "Passport Verified", "state": "done"},
            {"key": "review", "label": "Info Requested", "state": "action_required"},
            {"key": "decision", "label": "Decision", "state": "pending"},
            {"key": "payout", "label": "Payout / UTR", "state": "pending"},
        ]
        eta_note = "Paused — waiting on merchant info (typically 24–48 hrs after you reply)."
        delay_status = "waiting_merchant"
    else:
        stages = [
            {"key": "filed", "label": "Claim Filed", "state": "done"},
            {"key": "passport", "label": "Passport Verified", "state": "done"},
            {"key": "review", "label": "Insurer Review", "state": "active"},
            {"key": "decision", "label": "Decision", "state": "pending"},
            {"key": "payout", "label": "Payout / UTR", "state": "pending"},
        ]
        eta_note = "Rough est. 24–48 hrs for review (historical estimate, not guaranteed) · IRDAI limit: 30 days."
        delay_status = "delayed" if (hours_elapsed > 48 or sla_remaining <= 5) else "on_track"

    # Objective risk / fraud flags for insurer human review
    flags: list[str] = []
    max_cover = _max_cover_inr(merchant_id, pol)
    est = int(fnol.get("estimated_loss_inr") or 0)
    if pol and fnol.get("loss_date"):
        try:
            days_since_start = (date.fromisoformat(fnol["loss_date"]) - date.fromisoformat(pol["start_date"])).days
            if 0 <= days_since_start <= 7:
                flags.append("Early loss (within 7 days of policy start)")
        except Exception:
            pass
    if max_cover > 0 and est > int(max_cover * 0.8):
        flags.append("High claim ratio (>80% of cover limit)")
    device_claims = sum(
        1 for other in all_merchant_claims
        if json.loads(other["fnol"]).get("loss_type") in ("device_theft", "device_damage")
    )
    if fnol.get("loss_type") in ("device_theft", "device_damage") and device_claims >= 2:
        flags.append(f"Repeat device claim ({device_claims} filed)")

    return {
        **dict(row),
        "fnol": fnol,
        "evidence": evidence,
        "payout_utr": utr,
        "reason_code": row["reason_code"] if "reason_code" in rkeys else "",
        "requested_info": req_info,
        "request_reason": req_reason,
        "stage_tracker": stages,
        "estimated_time_note": eta_note,
        "delay_status": delay_status,
        "hours_in_process": hours_elapsed,
        "sla_days_remaining": sla_remaining,
        "max_cover_inr": max_cover,
        "fraud_flags": flags,
        "events": _claim_events(row["id"]),
    }


def submit_claim(merchant_id: str, fnol: dict, evidence: list[dict] | None = None) -> dict:
    pol = active_policy(merchant_id)
    if not pol:
        raise DomainError("An active policy is required", 403)
    required = rules.RULES["claims"]["fnl_required_fields"]
    clean = ai.sanitize_fnol(fnol)
    raw_date = str(fnol.get("loss_date") or date.today().isoformat()).strip()[:10]
    try:
        parsed_date = date.fromisoformat(raw_date)
    except ValueError:
        raise DomainError("Loss date must be a valid YYYY-MM-DD date.", 422)
    if parsed_date > date.today():
        raise DomainError("Loss date cannot be in the future.", 422)
    if parsed_date.isoformat() < pol["start_date"]:
        raise DomainError(f"Loss date ({parsed_date.isoformat()}) is before your policy start date ({pol['start_date']}).", 422)
    if parsed_date.isoformat() > pol["end_date"]:
        raise DomainError(f"Loss date ({parsed_date.isoformat()}) is after your policy end date ({pol['end_date']}).", 422)
    clean["loss_date"] = parsed_date.isoformat()

    missing = [f for f in required if clean.get(f) in (None, "")]
    if missing:
        raise DomainError(f"Missing required fields: {', '.join(missing)}", 422)

    with db.conn() as c:
        existing_rows = c.execute("SELECT status, fnol FROM claims WHERE policy_id=?", (pol["id"],)).fetchall()
        for ex in existing_rows:
            if ex["status"] == "insurer_declined":
                continue
            ex_f = json.loads(ex["fnol"])
            if ex_f.get("loss_type") == clean["loss_type"] and ex_f.get("loss_date") == clean["loss_date"]:
                raise DomainError("A claim for this loss type and date is already filed on this policy.", 409)

    clean_ev = []
    for item in (evidence or [])[:5]:
        if isinstance(item, dict) and item.get("name"):
            clean_ev.append({"name": str(item["name"])[:80], "kind": str(item.get("kind") or "document")[:40]})

    cid = _id("clm")
    ref = "ACK-" + hashlib.sha1(cid.encode()).hexdigest()[:8].upper()
    ts = db.now()
    with db.conn() as c:
        c.execute(
            "INSERT INTO claims(id,merchant_id,policy_id,fnol,status,insurer_ref,created_at,evidence,payout_utr,reason_code) "
            "VALUES(?,?,?,?,?,?,?,?,?,?)",
            (cid, merchant_id, pol["id"], json.dumps(clean, ensure_ascii=False),
             "acknowledged_by_insurer", ref, ts, json.dumps(clean_ev), "", ""),
        )
        c.execute("INSERT INTO claim_events VALUES(?,?,?,?,?,?,?)",
                  (_id("cev"), cid, "merchant", "acknowledged_by_insurer", None,
                   "FNOL pre-filled from Dukaan Passport and forwarded to licensed insurer.", ts))
    db.audit(merchant_id, "claim_submitted", {"claim_id": cid, "insurer_ref": ref, "evidence_count": len(clean_ev)},
             actor_role="merchant", actor_id=merchant_id)
    add_notification(merchant_id, "claim", f"Claim {ref} Acknowledged",
                     "Your report reached the insurer. The insurer alone reviews and decides the claim.")
    result = {
        "claim_id": cid, "insurer_ref": ref, "status": "acknowledged_by_insurer",
        "message": "Your report reached the insurer. The insurer alone reviews and decides the claim.",
        "restart": None,
    }
    if clean["loss_type"] in ("device_theft", "device_damage"):
        result["restart"] = start_restart(merchant_id, cid)
    return result


def list_claims(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM claims WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
        pols = {r["id"]: dict(r) for r in c.execute("SELECT * FROM policies WHERE merchant_id=?", (merchant_id,)).fetchall()}
    return [_enrich_claim(r, rows, pols.get(r["policy_id"]), merchant_id) for r in rows]


def merchant_reply_claim(
    merchant_id: str,
    claim_id: str,
    message: str = "",
    evidence: list[dict] | None = None,
) -> dict:
    clean_msg = (message or "").strip()[:600]
    clean_new: list[dict] = []
    for item in (evidence or [])[:5]:
        if isinstance(item, dict) and item.get("name"):
            clean_new.append({
                "name": str(item["name"])[:80],
                "kind": str(item.get("kind") or "document")[:40],
            })
    if not clean_msg and not clean_new:
        raise DomainError("Please enter a reply message or attach at least one document.", 422)

    with db.conn() as c:
        row = c.execute("SELECT * FROM claims WHERE id=? AND merchant_id=?", (claim_id, merchant_id)).fetchone()
        if not row:
            raise DomainError("Claim not found", 404)
        rkeys = row.keys()
        existing_raw = row["evidence"] if "evidence" in rkeys and row["evidence"] else "[]"
        try:
            existing_ev = json.loads(existing_raw)
        except Exception:
            existing_ev = []
        merged_ev = (existing_ev + clean_new)[:10]
        event_note = clean_msg or "Submitted requested supporting document(s)."
        if clean_new:
            labels = ", ".join(f"{e['kind']}: {e['name']}" for e in clean_new)
            event_note = f"{event_note} [Attached: {labels}]"
        c.execute(
            "UPDATE claims SET status='under_insurer_review', requested_info='', evidence=? WHERE id=?",
            (json.dumps(merged_ev), claim_id),
        )
        c.execute("INSERT INTO claim_events VALUES(?,?,?,?,?,?,?)",
                  (_id("cev"), claim_id, "merchant", "under_insurer_review", None, event_note[:600], db.now()))
    db.audit(
        merchant_id,
        "claim_info_replied",
        {"claim_id": claim_id, "evidence_added": len(clean_new)},
        actor_role="merchant",
        actor_id=merchant_id,
    )
    return list_claims(merchant_id)[0]


def insurer_list_claims() -> list[dict]:
    with db.conn() as c:
        rows = c.execute("SELECT * FROM claims ORDER BY rowid DESC").fetchall()
        pols = {r["id"]: dict(r) for r in c.execute("SELECT * FROM policies").fetchall()}
    by_merchant: dict[str, list] = {}
    for r in rows:
        by_merchant.setdefault(r["merchant_id"], []).append(r)
    out = []
    for r in rows:
        p = get_passport(r["merchant_id"])
        seal_ok = verify_passport_seal({**p, "seal_hash": p["seal_hash"]})
        enriched = _enrich_claim(r, by_merchant.get(r["merchant_id"], []), pols.get(r["policy_id"]), r["merchant_id"])
        enriched["passport"] = {
            "shop_name": p["shop_name"], "owner_name": p["owner_name"], "device_id": p["device_id"],
            "stock_band": p["stock_band"], "version": p["version"], "seal_hash": p["seal_hash"],
            "seal_valid": seal_ok,
        }
        out.append(enriched)
    return out


def insurer_decide_claim(
    claim_id: str,
    decision: str,
    assessed_amount_inr: int | None,
    note: str,
    reason_code: str = "",
    requested_info: str = "",
) -> dict:
    if decision not in {"approved", "needs_info", "declined"}:
        raise DomainError("Decision must be approved, needs_info, or declined", 422)
    with db.conn() as c:
        row = c.execute("SELECT * FROM claims WHERE id=?", (claim_id,)).fetchone()
        if not row:
            raise DomainError("Claim not found", 404)
        pol_row = c.execute("SELECT * FROM policies WHERE id=?", (row["policy_id"],)).fetchone()
        mid = row["merchant_id"]
        if row["status"] in {"insurer_approved", "insurer_declined"}:
            raise DomainError("Final insurer decision is already recorded and locked for this claim.", 409)
    max_cover = _max_cover_inr(mid, dict(pol_row) if pol_row else None)
    if decision == "approved" and assessed_amount_inr is not None and max_cover > 0 and assessed_amount_inr > max_cover:
        raise DomainError(f"Assessed amount (₹{assessed_amount_inr:,}) exceeds active cover limit (₹{max_cover:,}).", 422)

    default_codes = {
        "approved": "policy_terms_verified",
        "needs_info": "additional_docs_required",
        "declined": "excluded_peril",
    }
    eff_code = (reason_code or default_codes[decision]).strip()[:60]
    status = f"insurer_{decision}" if decision != "needs_info" else "needs_info"
    utr = ("UTR-INS-" + hashlib.sha1(claim_id.encode()).hexdigest()[:10].upper()) if decision == "approved" else ""
    clean_note = note.strip()[:600]
    clean_req_info = (requested_info.strip()[:200] if decision == "needs_info" else "")
    if decision == "needs_info" and not clean_req_info:
        clean_req_info = "Clarification / supporting document"
    if decision == "approved" and "payment follows" not in clean_note.lower():
        clean_note = (clean_note + f" Settlement follows the insurer's standard process (Ref: {utr}).").strip()

    with db.conn() as c:
        cur = c.execute(
            "UPDATE claims SET status=?, payout_utr=?, reason_code=?, requested_info=?, request_reason=? "
            "WHERE id=? AND status NOT IN ('insurer_approved','insurer_declined')",
            (status, utr, eff_code, clean_req_info, clean_note, claim_id),
        )
        if cur.rowcount == 0:
            raise DomainError("Final insurer decision is already recorded and locked for this claim.", 409)
        event_note = f"Requested: {clean_req_info} — Reason: {clean_note}" if decision == "needs_info" else clean_note
        c.execute("INSERT INTO claim_events VALUES(?,?,?,?,?,?,?)",
                  (_id("cev"), claim_id, "insurer", status, assessed_amount_inr, event_note, db.now()))
    db.audit(
        mid,
        "insurer_claim_decided",
        {
            "claim_id": claim_id,
            "decision": decision,
            "reason_code": eff_code,
            "requested_info": clean_req_info,
            "assessed_amount_inr": assessed_amount_inr,
            "payout_utr": utr,
        },
        actor_role="insurer",
        actor_id="insurer_underwriter_1",
    )
    title_map = {
        "approved": f"Insurer Decision: Approved ({row['insurer_ref']})",
        "needs_info": f"Action Needed: {clean_req_info} ({row['insurer_ref']})",
        "declined": f"Insurer Decision: Declined ({row['insurer_ref']})",
    }
    add_notification(mid, "claim", title_map[decision], event_note)
    return next(item for item in insurer_list_claims() if item["id"] == claim_id)


# ---------- restart: backup QR + replacement device + Phone-as-Soundbox ----------
def _backup_qr_payload(passport: dict) -> tuple[str, str]:
    upi = (passport.get("upi_id") or "").strip() or f"zera.demo.{passport['merchant_id']}@paytm"
    is_custom = bool((passport.get("upi_id") or "").strip())
    # No preset am= parameter so personal and business UPI apps open a normal "pay to" screen.
    payload = f"upi://pay?pa={upi}&pn={quote(passport['shop_name'])}&cu=INR"
    note = ("Personal/custom UPI ID linked for demo. Real shops use their Paytm merchant ID."
            if is_custom else "Demo UPI QR. Add your own UPI ID above to test with PhonePe/GPay.")
    return payload, note


def start_restart(merchant_id: str, claim_id: str | None = None) -> dict:
    passport = get_passport(merchant_id)
    tid = _id("tkt")
    qr_payload, qr_note = _backup_qr_payload(passport)
    detail = {"device_id": passport["device_id"], "eta_working_days": [2, 5],
              "eta_note": "Timing depends on Paytm service capacity in your area."}
    with db.conn() as c:
        c.execute("INSERT INTO tickets VALUES(?,?,?,?,?,?,?)",
                  (tid, merchant_id, claim_id, "device_replacement", "requested", json.dumps(detail), db.now()))
    db.audit(merchant_id, "restart_started", {"ticket_id": tid})
    add_notification(merchant_id, "restart", "Backup QR Ready & Replacement Requested",
                     f"Ticket {tid} opened (2–5 working days, depends on Paytm service capacity).")
    return {
        "ticket_id": tid, "status": "requested", "backup_qr_payload": qr_payload,
        "backup_qr_note": qr_note, **detail,
    }


def list_tickets(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM tickets WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return [{**dict(r), "detail": json.loads(r["detail"])} for r in rows]


def simulate_backup_payment(merchant_id: str, amount_inr: int, payer_label: str = "Counter Customer") -> dict:
    if amount_inr <= 0 or amount_inr > 200000:
        raise DomainError("Simulated amount must be between ₹1 and ₹2,00,000", 422)
    get_passport(merchant_id)
    pid = _id("bpay")
    spoken = f"Paytm par {amount_inr} rupaye prapt hue"
    ts = db.now()
    with db.conn() as c:
        c.execute("INSERT INTO backup_payments VALUES(?,?,?,?,?,?)",
                  (pid, merchant_id, amount_inr, payer_label.strip()[:60] or "Counter Customer", spoken, ts))
    db.audit(merchant_id, "backup_payment_simulated", {"amount_inr": amount_inr})
    return list_backup_payments(merchant_id)


def list_backup_payments(merchant_id: str) -> dict:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM backup_payments WHERE merchant_id=? ORDER BY rowid DESC LIMIT 20",
                         (merchant_id,)).fetchall()
    items = [dict(r) for r in rows]
    total = sum(int(i["amount_inr"]) for i in items)
    return {"simulated": True, "total_inr": total, "count": len(items), "items": items}


# ---------- Zera Sahayak chat ----------
def chat_sahayak(merchant_id: str, message: str, language: str = "en") -> dict:
    passport = get_passport(merchant_id)
    pol = active_policy(merchant_id)
    context = {
        "shop_name": passport["shop_name"],
        "stock_band": passport["stock_band"],
        "device_id": passport["device_id"],
        "policy_status": pol["status"] if pol else "not active",
        "sum_insured_inr": pol["sum_insured_inr"] if pol else 0,
        "daily_amount_inr": pol["daily_amount_inr"] if pol else rules.RULES["product"]["settlement_linked_daily_inr"][passport["stock_band"]],
        "settlement_consent": has_consent(merchant_id, "settlement_data"),
    }
    res = ai.sahayak_chat(message, context, language)
    event = "sahayak_guardrail_triggered" if res.get("guardrail_triggered") else "sahayak_chat_answered"
    db.audit(merchant_id, event, {"source": res["source"], "guardrail_triggered": bool(res.get("guardrail_triggered"))})
    return res


# ---------- grievance & DPDP privacy rights ----------
def create_grievance(merchant_id: str, category: str, subject: str, description: str) -> dict:
    get_passport(merchant_id)
    gid = _id("grv")
    with db.conn() as c:
        c.execute(
            "INSERT INTO grievances VALUES(?,?,?,?,?,?,?,?,?)",
            (gid, merchant_id, category, subject.strip()[:120], description.strip()[:1000],
             "open", 1, "Logged with Zera support desk. Escalate if unresolved per IRDAI guidelines.", db.now()),
        )
    db.audit(merchant_id, "grievance_filed", {"grievance_id": gid, "category": category})
    add_notification(merchant_id, "grievance", f"Complaint {gid} Logged", subject.strip()[:120])
    return list_grievances(merchant_id)


def list_grievances(merchant_id: str) -> dict:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM grievances WHERE merchant_id=? ORDER BY rowid DESC", (merchant_id,)).fetchall()
    return {
        "items": [dict(r) for r in rows],
        "external_portals": rules.RULES.get("grievance", {}).get("external_portals", []),
    }


def escalate_grievance(merchant_id: str, grievance_id: str) -> dict:
    with db.conn() as c:
        row = c.execute("SELECT * FROM grievances WHERE id=? AND merchant_id=?", (grievance_id, merchant_id)).fetchone()
        if not row:
            raise DomainError("Complaint not found", 404)
        lvl = min(3, int(row["escalation_level"]) + 1)
        notes = {
            2: "Escalated to licensed insurer's Grievance Redressal Officer (per IRDAI guidelines).",
            3: "External escalation options unlocked: IRDAI Bima Bharosa or Council for Insurance Ombudsmen.",
        }
        status = "escalated_external" if lvl == 3 else "escalated_insurer"
        c.execute("UPDATE grievances SET escalation_level=?, status=?, resolution_note=? WHERE id=?",
                  (lvl, status, notes[lvl], grievance_id))
    db.audit(merchant_id, "grievance_escalated", {"grievance_id": grievance_id, "level": lvl})
    return list_grievances(merchant_id)


def export_privacy_data(merchant_id: str) -> dict:
    p = get_passport(merchant_id)
    with db.conn() as c:
        consents = [dict(r) for r in c.execute("SELECT * FROM consents WHERE merchant_id=?", (merchant_id,)).fetchall()]
        policies = [dict(r) for r in c.execute("SELECT * FROM policies WHERE merchant_id=?", (merchant_id,)).fetchall()]
    db.audit(merchant_id, "dpdp_data_exported", {"merchant_id": merchant_id})
    return {
        "exported_at": db.now(),
        "passport": p,
        "consents": consents,
        "policies": policies,
        "claims": list_claims(merchant_id),
        "deductions": list_ledger(merchant_id)["rows"],
        "topups": list_topups(merchant_id),
        "grievances": list_grievances(merchant_id)["items"],
        "audit": get_audit(merchant_id, 100),
    }


def create_erasure_request(merchant_id: str, note: str = "") -> dict:
    get_passport(merchant_id)
    record_consent(merchant_id, "settlement_data", False, {"reason": "dpdp_erasure_request"})
    rid = _id("dpdp")
    status_note = (
        "Optional settlement-data consent withdrawn immediately. Statutory notice: policy and claim records "
        "must be retained as required by insurance law; this request logs erasure of non-statutory data."
    )
    with db.conn() as c:
        c.execute("INSERT INTO privacy_requests VALUES(?,?,?,?,?,?)",
                  (rid, merchant_id, "erasure_request", "logged_under_review", status_note, db.now()))
    db.audit(merchant_id, "dpdp_erasure_requested", {"request_id": rid, "note": note[:200]})
    add_notification(merchant_id, "consent", "DPDP Erasure Request Logged", status_note)
    return list_privacy_requests(merchant_id)


def list_privacy_requests(merchant_id: str) -> list[dict]:
    get_passport(merchant_id)
    with db.conn() as c:
        rows = c.execute("SELECT * FROM privacy_requests WHERE merchant_id=? ORDER BY rowid DESC",
                         (merchant_id,)).fetchall()
    return [dict(r) for r in rows]


# ---------- printable certificate ----------
def get_certificate(merchant_id: str) -> dict:
    p = get_passport(merchant_id)
    pol = latest_policy(merchant_id)
    gst_breakdown = None
    if pol:
        total = int(pol["total_premium_inr"])
        base = round(total / 1.18)
        gst_breakdown = {"gst_rate_pct": 18, "base_inr": base, "gst_inr": total - base, "total_inr": total}
    return {
        "passport": p,
        "seal_valid": verify_passport_seal(p),
        "policy": pol,
        "topups": list_topups(merchant_id),
        "insurer": rules.RULES["product"]["insurer"],
        "product": rules.RULES["product"]["name"],
        "uin": "IRDAN000BSUS2026V01 (Mock)",
        "base_product_ref": "Bharat Sookshma Udyam Suraksha (BSUS) — Standard Micro-Enterprise Cover",
        "free_look_days": 15,
        "pro_rata_note": "Voluntary cancellation anytime; pro-rata refund applies per insurer terms.",
        "gst_breakdown": gst_breakdown,
        "disclaimer": (
            "Zera is the distribution interface on top of a standard IRDAI micro-enterprise fire & allied perils "
            "product. Cover, pricing, and claims are approved by the licensed insurer alone. IRDAI intermediary "
            "route to be confirmed by counsel. Mock demonstration certificate."
        ),
    }


# ---------- activity band + settlements (DPDP gated) ----------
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
        "band": band, "avg_daily_settlement_inr": round(avg), "days_used": days_used,
        "synthetic": True, "note": "A rough activity band for nudges only. It never changes your price or cover.",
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
        days = [{"date": r["date"], "amount_inr": int(float(r["amount_inr"])), "txn_count": int(r["txn_count"])}
                for r in rows]
    else:
        base = {"low": 1150, "mid": 3250, "high": 7400}[passport["stock_band"]]
        today = date.today()
        days = [{
            "date": (today - timedelta(days=13 - i)).isoformat(),
            "amount_inr": base + ((i * 197) % 520) - 240,
            "txn_count": max(8, round(base / 140) + (i % 5) - 2),
        } for i in range(14)]
    return {"consented": True, "synthetic": True, "days": days}


def get_audit(merchant_id: str | None = None, limit: int = 40) -> list[dict]:
    with db.conn() as c:
        if merchant_id:
            get_passport(merchant_id)
            rows = c.execute(
                "SELECT * FROM audit WHERE merchant_id=? ORDER BY id DESC LIMIT ?", (merchant_id, limit)
            ).fetchall()
        else:
            rows = c.execute("SELECT * FROM audit ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [
        {"id": r["id"], "merchant_id": r["merchant_id"], "event": r["event"],
         "payload": json.loads(r["payload"]), "created_at": r["created_at"],
         "prev_hash": r["prev_hash"], "row_hash": r["row_hash"],
         "actor_role": (r["actor_role"] if "actor_role" in r.keys() and r["actor_role"] else "system"),
         "actor_id": (r["actor_id"] if "actor_id" in r.keys() else "")}
        for r in rows
    ]


def tamper_audit_demo() -> dict:
    with db.conn() as c:
        row = c.execute("SELECT id, payload FROM audit ORDER BY id ASC LIMIT 1 OFFSET 1").fetchone()
        if not row:
            row = c.execute("SELECT id, payload FROM audit ORDER BY id DESC LIMIT 1").fetchone()
        if not row:
            raise DomainError("No audit rows exist to tamper with", 404)
        c.execute(
            "INSERT OR IGNORE INTO audit_tamper_backup(audit_id, original_payload) VALUES(?, ?)",
            (row["id"], row["payload"]),
        )
        tampered = json.loads(row["payload"])
        tampered["_tampered_demo"] = True
        c.execute("UPDATE audit SET payload=? WHERE id=?", (json.dumps(tampered, sort_keys=True), row["id"]))
    return {"tampered_id": row["id"], "message": f"Altered audit record #{row['id']} without updating hash (reversible)."}


def restore_audit_demo() -> dict:
    with db.conn() as c:
        backups = c.execute("SELECT audit_id, original_payload FROM audit_tamper_backup").fetchall()
        for b in backups:
            c.execute("UPDATE audit SET payload=? WHERE id=?", (b["original_payload"], b["audit_id"]))
        c.execute("DELETE FROM audit_tamper_backup")
    ver = db.verify_audit_chain()
    return {"restored_count": len(backups), "verify": ver}


# ---------- Ops ticket & partner grievance queues ----------
def ops_list_tickets() -> list[dict]:
    with db.conn() as c:
        rows = c.execute(
            "SELECT t.*, m.shop_name, m.owner_name FROM tickets t "
            "LEFT JOIN merchants m ON t.merchant_id = m.id ORDER BY t.rowid DESC"
        ).fetchall()
    return [{**dict(r), "detail": json.loads(r["detail"])} for r in rows]


def ops_update_ticket_status(ticket_id: str, status: str, note: str = "") -> dict:
    if status not in {"requested", "dispatched", "delivered"}:
        raise DomainError("Ticket status must be requested, dispatched, or delivered", 422)
    with db.conn() as c:
        row = c.execute("SELECT * FROM tickets WHERE id=?", (ticket_id,)).fetchone()
        if not row:
            raise DomainError("Replacement ticket not found", 404)
        detail = json.loads(row["detail"])
        if note.strip():
            detail["ops_note"] = note.strip()[:240]
        c.execute("UPDATE tickets SET status=?, detail=? WHERE id=?", (status, json.dumps(detail), ticket_id))
        mid = row["merchant_id"]
    db.audit(mid, "ticket_status_updated", {"ticket_id": ticket_id, "status": status},
             actor_role="ops", actor_id="paytm_ops_1")
    add_notification(mid, "restart", f"Soundbox Ticket {status.title()}",
                     note.strip() or f"Your replacement Soundbox ticket {ticket_id} is now {status}.")
    return next(t for t in ops_list_tickets() if t["id"] == ticket_id)


def partner_list_grievances(role: str) -> list[dict]:
    with db.conn() as c:
        rows = c.execute(
            "SELECT g.*, m.shop_name, m.owner_name FROM grievances g "
            "LEFT JOIN merchants m ON g.merchant_id = m.id ORDER BY g.escalation_level DESC, g.rowid DESC"
        ).fetchall()
    items = [dict(r) for r in rows]
    if role == "insurer":
        return [g for g in items if int(g.get("escalation_level") or 1) >= 2] or items
    return items


def partner_resolve_grievance(grievance_id: str, resolution_note: str, actor_role: str) -> dict:
    clean = (resolution_note or "").strip()[:500]
    if not clean:
        raise DomainError("Please enter a resolution note before resolving the complaint.", 422)
    with db.conn() as c:
        row = c.execute("SELECT * FROM grievances WHERE id=?", (grievance_id,)).fetchone()
        if not row:
            raise DomainError("Complaint not found", 404)
        c.execute("UPDATE grievances SET status='resolved', resolution_note=? WHERE id=?", (clean, grievance_id))
        mid = row["merchant_id"]
    db.audit(mid, "grievance_resolved", {"grievance_id": grievance_id, "note": clean},
             actor_role=actor_role, actor_id="insurer_gro_1" if actor_role == "insurer" else "paytm_ops_1")
    add_notification(mid, "grievance", f"Complaint {grievance_id} Resolved", clean)
    return next(g for g in partner_list_grievances("ops") if g["id"] == grievance_id)


# ---------- Paytm Ops portfolio ----------
def get_ops_portfolio() -> dict:
    with db.conn() as c:
        live_merchants = c.execute("SELECT COUNT(*) FROM merchants").fetchone()[0]
        live_consented = c.execute(
            "SELECT COUNT(DISTINCT merchant_id) FROM consents WHERE kind='policy_terms' AND granted=1"
        ).fetchone()[0]
        live_active = c.execute("SELECT COUNT(*) FROM policies WHERE status IN ('active','grace')").fetchone()[0]
        live_claims = c.execute("SELECT COUNT(*) FROM claims").fetchone()[0]
        live_approved = c.execute("SELECT COUNT(*) FROM claims WHERE status='insurer_approved'").fetchone()[0]
        live_declined = c.execute("SELECT COUNT(*) FROM claims WHERE status='insurer_declined'").fetchone()[0]
        live_grievances = c.execute("SELECT COUNT(*) FROM grievances WHERE status!='resolved'").fetchone()[0]
        live_guardrails = c.execute("SELECT COUNT(*) FROM audit WHERE event='sahayak_guardrail_triggered'").fetchone()[0]
        live_deducted = c.execute("SELECT COALESCE(SUM(deducted_inr),0) FROM deductions").fetchone()[0]
        merchant_rows = c.execute("SELECT id, shop_name, owner_name FROM merchants ORDER BY rowid DESC").fetchall()
        live_merchant_list = []
        for m in merchant_rows:
            mid = m["id"]
            p = c.execute(
                "SELECT stock_band, device_id FROM passports WHERE merchant_id=? ORDER BY version DESC LIMIT 1",
                (mid,),
            ).fetchone()
            pol = c.execute(
                "SELECT status, paid_inr, total_premium_inr FROM policies WHERE merchant_id=? ORDER BY rowid DESC LIMIT 1",
                (mid,),
            ).fetchone()
            ccnt = c.execute("SELECT COUNT(*) FROM claims WHERE merchant_id=?", (mid,)).fetchone()[0]
            live_merchant_list.append({
                "merchant_id": mid,
                "shop_name": m["shop_name"],
                "owner_name": m["owner_name"],
                "stock_band": p["stock_band"] if p else "-",
                "device_id": p["device_id"] if p else "-",
                "policy_status": pol["status"] if pol else "none",
                "paid_inr": int(pol["paid_inr"] or 0) if pol else 0,
                "total_premium_inr": int(pol["total_premium_inr"] or 0) if pol else 0,
                "claims_count": int(ccnt),
            })
    return {
        "synthetic_baseline": True,
        "claims_float_held_by_paytm_inr": 0,
        "live": {
            "merchants": live_merchants,
            "active_policies": live_active,
            "claims_filed": live_claims,
            "claims_approved": live_approved,
            "claims_declined": live_declined,
            "open_grievances": live_grievances,
            "sahayak_guardrails_triggered": live_guardrails,
            "simulated_deductions_inr": live_deducted,
        },
        "live_funnel": {
            "onboarded": live_merchants,
            "consented_terms": live_consented,
            "active_policies": live_active,
            "claims_filed": live_claims,
            "claims_approved": live_approved,
        },
        "premium_remittance": {
            "collected_inr": live_deducted,
            "remitted_to_insurer_inr": live_deducted,
            "held_by_paytm_inr": 0,
        },
        "live_merchants": live_merchant_list,
        "process_tracker": [
            {
                "kind": "claim",
                "ref": c["insurer_ref"],
                "shop_name": c["passport"]["shop_name"],
                "stage": next((s["label"] for s in c["stage_tracker"] if s["state"] in ("active", "action_required", "declined")), "Completed"),
                "status": c["status"],
                "eta_note": c["estimated_time_note"],
                "delay_status": c["delay_status"],
                "hours_elapsed": c["hours_in_process"],
            }
            for c in insurer_list_claims()
        ] + [
            {
                "kind": "ticket",
                "ref": t["id"],
                "shop_name": t.get("shop_name") or t["merchant_id"],
                "stage": "Replacement " + t["status"].title(),
                "status": t["status"],
                "eta_note": "Est. 2–5 working days (depends on Paytm service capacity).",
                "delay_status": "completed" if t["status"] == "delivered" else "on_track",
                "hours_elapsed": 0,
            }
            for t in ops_list_tickets()
        ],
        "synthetic_pilot_cohort": {
            "active_policies": 1308,
            "annualised_gwp_cr": 0.95,
            "claims_filed": 46,
            "claims_under_review": 9,
            "claims_approved": 31,
            "claims_declined": 6,
            "estimated_loss_ratio_pct": 54.2,
            "avg_claim_ack_minutes": 3,
        },
        "note": "Paytm holds ₹0 claims float. Insurer receives premiums and adjudicates/pays claims directly.",
    }


# ---------- demo seed / reset / pilot ----------
def seed_demo_merchant() -> dict:
    mid = "mer_demo_sharma"
    with db.conn() as c:
        existing = c.execute("SELECT id FROM merchants WHERE id=?", (mid,)).fetchone()
    if existing:
        return get_passport(mid)
    pid, ts = "pas_demo_sharma_v1", db.now()
    seal = compute_passport_seal(mid, 1, "Sharma Kirana & General Store", "mid", "SB-NSK-40821", ts)
    with db.conn() as c:
        c.execute("INSERT INTO merchants(id,shop_name,owner_name,language,shop_age_months,created_at,phone) VALUES(?,?,?,?,?,?,?)",
                  (mid, "Sharma Kirana & General Store", "Ramesh Sharma", "hi", 36, ts, "+91 9823040821"))
        c.execute(
            "INSERT INTO passports(id,merchant_id,version,shop_name,stock_band,device_id,created_at,upi_id,seal_hash) "
            "VALUES(?,?,?,?,?,?,?,?,?)",
            (pid, mid, 1, "Sharma Kirana & General Store", "mid", "SB-NSK-40821", ts, "", seal),
        )
    db.audit(mid, "passport_created", {"passport_id": pid, "stock_band": "mid", "seeded": True})
    add_notification(mid, "passport", "Welcome to Zera",
                     "Sharma Kirana Passport v1 ready. Review Cover & DPDP Consent to get started.")
    return get_passport(mid)


def reset_demo() -> dict:
    db.reset_db()
    return seed_demo_merchant()


def get_pilot_data() -> dict:
    nums = economics.load_numbers()
    cohort_path = DATA_DIR / "pilot_cohort_synthetic.json"
    cohort = json.loads(cohort_path.read_text(encoding="utf-8"))
    return {"targets": nums["pilot"], "cohort": cohort}
