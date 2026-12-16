"""Economics model. Every figure comes from numbers.yaml; nothing is hard-coded here."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml

CRORE = 10_000_000
NUMBERS_PATH = Path(__file__).resolve().parents[3] / "numbers.yaml"


def load_numbers(path: Path = NUMBERS_PATH) -> dict:
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


def annual_premium_per_policy(daily_inr: float, days: int = 365) -> float:
    return daily_inr * days


def gross_premium_cr(policies: float, daily_inr: float, days: int = 365) -> float:
    """Insurer's gross written premium in INR crore (not Paytm revenue)."""
    return policies * annual_premium_per_policy(daily_inr, days) / CRORE


def paytm_revenue_cr(gwp_cr: float, yield_pct: float) -> float:
    return gwp_cr * yield_pct / 100


def breakeven_policies(opex_cr: float, daily_inr: float, yield_pct: float, days: int = 365) -> int:
    """Average active policies at which intermediary revenue equals operating cost."""
    revenue_per_policy_inr = annual_premium_per_policy(daily_inr, days) * yield_pct / 100
    return round(opex_cr * CRORE / revenue_per_policy_inr)


@dataclass(frozen=True)
class YearRow:
    year: int
    avg_policies: int
    gwp_cr: float
    revenue_cr: float
    opex_cr: float
    contribution_cr: float


def model_table(numbers: dict, yield_pct: float | None = None, daily_inr: float | None = None) -> list[YearRow]:
    daily = daily_inr if daily_inr is not None else numbers["pricing"]["daily_premium_inr"]["value"]
    y = yield_pct if yield_pct is not None else numbers["revenue"]["intermediary_yield_pct"]["value"]
    days = numbers["pricing"]["days_per_year"]["value"]
    rows = []
    for r in numbers["model_years"]:
        gwp = gross_premium_cr(r["avg_policies"], daily, days)
        rev = paytm_revenue_cr(gwp, y)
        rows.append(YearRow(r["year"], r["avg_policies"], gwp, rev, r["opex_cr"], rev - r["opex_cr"]))
    return rows


def market_scenarios(numbers: dict) -> dict:
    """Opt-in hypotheses applied to the Paytm subscription-merchant base."""
    base_cr = numbers["market"]["paytm_subscription_merchants_cr"]["value"]
    daily = numbers["pricing"]["daily_premium_inr"]["value"]
    days = numbers["pricing"]["days_per_year"]["value"]
    y = numbers["revenue"]["intermediary_yield_pct"]["value"]
    out = {}
    for label, key in (("year1", "optin_year1_pct"), ("year2", "optin_year2_pct")):
        policies = base_cr * CRORE * numbers["funnel"][key]["value"] / 100
        gwp = gross_premium_cr(policies, daily, days)
        out[label] = {"policies": round(policies), "gwp_cr": gwp, "paytm_cr": paytm_revenue_cr(gwp, y)}
    return out
