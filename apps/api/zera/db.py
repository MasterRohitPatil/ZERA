"""Tiny SQLite layer. One connection per call keeps it thread-safe for a demo-scale API."""
from __future__ import annotations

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
  shop_age_months INTEGER, created_at TEXT);
CREATE TABLE IF NOT EXISTS passports(
  id TEXT PRIMARY KEY, merchant_id TEXT, version INTEGER, shop_name TEXT,
  stock_band TEXT, device_id TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS consents(
  id TEXT PRIMARY KEY, merchant_id TEXT, kind TEXT, granted INTEGER,
  detail TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS policies(
  id TEXT PRIMARY KEY, merchant_id TEXT, passport_id TEXT, status TEXT,
  daily_amount_inr INTEGER, total_premium_inr INTEGER, sum_insured_inr INTEGER,
  start_date TEXT, end_date TEXT, created_at TEXT, cancelled_at TEXT);
CREATE TABLE IF NOT EXISTS claims(
  id TEXT PRIMARY KEY, merchant_id TEXT, policy_id TEXT, fnol TEXT,
  status TEXT, insurer_ref TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS tickets(
  id TEXT PRIMARY KEY, merchant_id TEXT, claim_id TEXT, kind TEXT,
  status TEXT, detail TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY AUTOINCREMENT, merchant_id TEXT, event TEXT,
  payload TEXT, created_at TEXT);
"""


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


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


def reset_db() -> None:
    DB_PATH.unlink(missing_ok=True)
    init_db()


def audit(merchant_id: str, event: str, payload: dict | None = None) -> None:
    with conn() as c:
        c.execute(
            "INSERT INTO audit(merchant_id,event,payload,created_at) VALUES(?,?,?,?)",
            (merchant_id, event, json.dumps(payload or {}, ensure_ascii=False), now()),
        )
