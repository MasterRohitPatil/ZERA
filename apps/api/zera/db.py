"""SQLite persistence layer with idempotent migrations and tamper-evident hash-chained audit."""
from __future__ import annotations

import hashlib
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(os.environ.get("ZERA_DB", Path(__file__).resolve().parents[1] / "zera.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS merchants(
  id TEXT PRIMARY KEY, shop_name TEXT, owner_name TEXT, language TEXT,
  shop_age_months INTEGER, created_at TEXT, phone TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS passports(
  id TEXT PRIMARY KEY, merchant_id TEXT, version INTEGER, shop_name TEXT,
  stock_band TEXT, device_id TEXT, created_at TEXT,
  upi_id TEXT DEFAULT '', seal_hash TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS consents(
  id TEXT PRIMARY KEY, merchant_id TEXT, kind TEXT, granted INTEGER,
  detail TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS policies(
  id TEXT PRIMARY KEY, merchant_id TEXT, passport_id TEXT, status TEXT,
  daily_amount_inr INTEGER, total_premium_inr INTEGER, sum_insured_inr INTEGER,
  start_date TEXT, end_date TEXT, created_at TEXT, cancelled_at TEXT,
  paused INTEGER DEFAULT 0, missed_days INTEGER DEFAULT 0, paid_inr INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS claims(
  id TEXT PRIMARY KEY, merchant_id TEXT, policy_id TEXT, fnol TEXT,
  status TEXT, insurer_ref TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS claim_events(
  id TEXT PRIMARY KEY, claim_id TEXT, actor_role TEXT, status TEXT,
  assessed_amount_inr INTEGER, note TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS tickets(
  id TEXT PRIMARY KEY, merchant_id TEXT, claim_id TEXT, kind TEXT,
  status TEXT, detail TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS deductions(
  id TEXT PRIMARY KEY, merchant_id TEXT, policy_id TEXT, day_date TEXT,
  settlement_inr INTEGER, deducted_inr INTEGER, net_credit_inr INTEGER,
  paid_total_inr INTEGER, status TEXT, note TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS topups(
  id TEXT PRIMARY KEY, merchant_id TEXT, policy_id TEXT, kind TEXT, name TEXT,
  daily_amount_inr INTEGER, cover_period_days INTEGER, total_premium_inr INTEGER,
  extra_sum_insured_inr INTEGER, status TEXT, start_date TEXT, end_date TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS notifications(
  id TEXT PRIMARY KEY, merchant_id TEXT, kind TEXT, title TEXT, body TEXT,
  is_read INTEGER DEFAULT 0, created_at TEXT);
CREATE TABLE IF NOT EXISTS grievances(
  id TEXT PRIMARY KEY, merchant_id TEXT, category TEXT, subject TEXT,
  description TEXT, status TEXT, escalation_level INTEGER DEFAULT 1,
  resolution_note TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS privacy_requests(
  id TEXT PRIMARY KEY, merchant_id TEXT, kind TEXT, status TEXT,
  note TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS backup_payments(
  id TEXT PRIMARY KEY, merchant_id TEXT, amount_inr INTEGER,
  payer_label TEXT, spoken_text TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY AUTOINCREMENT, merchant_id TEXT, event TEXT,
  payload TEXT, created_at TEXT, prev_hash TEXT DEFAULT '', row_hash TEXT DEFAULT '',
  actor_role TEXT DEFAULT '', actor_id TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS audit_tamper_backup(
  audit_id INTEGER PRIMARY KEY, original_payload TEXT);
"""

MIGRATIONS = [
    ("merchants", "phone", "TEXT DEFAULT ''"),
    ("merchants", "shop_type", "TEXT DEFAULT 'Kirana & General Store'"),
    ("merchants", "gstin", "TEXT DEFAULT ''"),
    ("merchants", "pan_no", "TEXT DEFAULT ''"),
    ("merchants", "aadhaar_no", "TEXT DEFAULT ''"),
    ("merchants", "shop_established", "TEXT DEFAULT ''"),
    ("passports", "upi_id", "TEXT DEFAULT ''"),
    ("passports", "seal_hash", "TEXT DEFAULT ''"),
    ("policies", "paused", "INTEGER DEFAULT 0"),
    ("policies", "missed_days", "INTEGER DEFAULT 0"),
    ("policies", "paid_inr", "INTEGER DEFAULT 0"),
    ("claims", "evidence", "TEXT DEFAULT '[]'"),
    ("claims", "payout_utr", "TEXT DEFAULT ''"),
    ("claims", "reason_code", "TEXT DEFAULT ''"),
    ("claims", "requested_info", "TEXT DEFAULT ''"),
    ("claims", "request_reason", "TEXT DEFAULT ''"),
    ("audit", "prev_hash", "TEXT DEFAULT ''"),
    ("audit", "row_hash", "TEXT DEFAULT ''"),
    ("audit", "actor_role", "TEXT DEFAULT ''"),
    ("audit", "actor_id", "TEXT DEFAULT ''"),
]


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def compute_audit_hash(
    prev_hash: str,
    merchant_id: str,
    event: str,
    payload_json: str,
    created_at: str,
    actor_role: str = "",
    actor_id: str = "",
) -> str:
    if actor_role:
        raw = f"{prev_hash}|{merchant_id}|{event}|{payload_json}|{created_at}|{actor_role}|{actor_id}"
    else:
        raw = f"{prev_hash}|{merchant_id}|{event}|{payload_json}|{created_at}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@contextmanager
def conn():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    try:
        yield c
        c.commit()
    finally:
        c.close()


def init_db() -> None:
    with conn() as c:
        c.executescript(SCHEMA)
        for table, col, ddl in MIGRATIONS:
            existing = {r["name"] for r in c.execute(f"PRAGMA table_info({table})").fetchall()}
            if col not in existing:
                c.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")


def reset_db() -> None:
    DB_PATH.unlink(missing_ok=True)
    init_db()


def audit(
    merchant_id: str,
    event: str,
    payload: dict | None = None,
    actor_role: str = "system",
    actor_id: str = "",
) -> dict:
    payload_json = json.dumps(payload or {}, ensure_ascii=False, sort_keys=True)
    ts = now()
    eff_actor_id = actor_id or (merchant_id if actor_role == "merchant" else actor_role)
    with conn() as c:
        last = c.execute("SELECT row_hash FROM audit ORDER BY id DESC LIMIT 1").fetchone()
        prev_hash = (last["row_hash"] if last and last["row_hash"] else "GENESIS")
        row_hash = compute_audit_hash(prev_hash, merchant_id, event, payload_json, ts, actor_role, eff_actor_id)
        cur = c.execute(
            "INSERT INTO audit(merchant_id,event,payload,created_at,prev_hash,row_hash,actor_role,actor_id) "
            "VALUES(?,?,?,?,?,?,?,?)",
            (merchant_id, event, payload_json, ts, prev_hash, row_hash, actor_role, eff_actor_id),
        )
        return {"id": cur.lastrowid, "prev_hash": prev_hash, "row_hash": row_hash, "actor_role": actor_role, "actor_id": eff_actor_id}


def verify_audit_chain() -> dict:
    with conn() as c:
        rows = c.execute("SELECT * FROM audit ORDER BY id ASC").fetchall()
    expected_prev = "GENESIS"
    latest_hash = "GENESIS"
    for r in rows:
        rkeys = r.keys()
        row_prev = r["prev_hash"] or ""
        row_hash = r["row_hash"] or ""
        row_actor_role = r["actor_role"] if "actor_role" in rkeys else ""
        row_actor_id = r["actor_id"] if "actor_id" in rkeys else ""
        if row_prev != expected_prev:
            return {
                "valid": False,
                "checked_rows": len(rows),
                "broken_at_id": r["id"],
                "latest_hash": latest_hash,
                "reason": f"Chain link broken at record #{r['id']} (prev_hash mismatch)",
            }
        recomputed = compute_audit_hash(
            row_prev, r["merchant_id"], r["event"], r["payload"], r["created_at"], row_actor_role, row_actor_id
        )
        if recomputed != row_hash:
            return {
                "valid": False,
                "checked_rows": len(rows),
                "broken_at_id": r["id"],
                "latest_hash": latest_hash,
                "reason": f"Record #{r['id']} content hash mismatch (payload or metadata altered)",
            }
        expected_prev = row_hash
        latest_hash = row_hash
    return {
        "valid": True,
        "checked_rows": len(rows),
        "broken_at_id": None,
        "latest_hash": latest_hash,
        "reason": "All records verified against SHA-256 hash chain",
    }
