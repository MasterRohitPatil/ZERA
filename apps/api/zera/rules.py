"""Insurer-approved rules (mock). Pricing and eligibility are decided ONLY here, never by AI."""
from __future__ import annotations

from datetime import date
from pathlib import Path

import yaml

RULES_PATH = Path(__file__).resolve().parents[3] / "rules" / "insurer_rules.yaml"


def load_rules(path: Path = RULES_PATH) -> dict:
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


RULES = load_rules()


class NotEligible(Exception):
    pass


def check_eligibility(stock_band: str, shop_age_months: int, has_device: bool) -> None:
    el = RULES["eligibility"]
    if stock_band not in el["allowed_stock_bands"]:
        raise NotEligible(f"Unknown stock band '{stock_band}'")
    if shop_age_months < el["min_shop_age_months"]:
        raise NotEligible(f"Shop must be at least {el['min_shop_age_months']} months old")
    if el["device_required"] and not has_device:
        raise NotEligible("A Paytm device is required")


def build_offer(stock_band: str, start: date | None = None) -> dict:
    """Everything the merchant must see before opting in. Total premium is always disclosed."""
    p = RULES["product"]
    daily = p["settlement_linked_daily_inr"][stock_band]
    days = p["cover_period_days"]
    start = start or date.today()
    return {
        "product": p["name"],
        "insurer": p["insurer"],
        "stock_band": stock_band,
        "daily_amount_inr": daily,
        "cover_period_days": days,
        "total_premium_inr": daily * days,
        "sum_insured_inr": p["sum_insured_inr"][stock_band],
        "covers": p["covers"],
        "exclusions": p["exclusions"],
        "start_date": start.isoformat(),
        "cancel_anytime": True,
        "notice": "Cover and claims are approved by the insurer alone. Claim payment follows the insurer's review and is not immediate.",
    }


def contains_banned_language(text: str) -> list[str]:
    banned = RULES["disclosures"]["never_say"]
    low = text.lower()
    return [w for w in banned if w in low]
