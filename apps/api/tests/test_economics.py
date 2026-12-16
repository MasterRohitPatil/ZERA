"""Re-derives every number printed in the one-pager from numbers.yaml."""
import pytest

from zera import economics as e

N = e.load_numbers()


def test_annual_premium_is_7300():
    assert e.annual_premium_per_policy(20) == 7300


def test_model_table_matches_pitch():
    y1, y2, y3 = e.model_table(N)
    assert y1.gwp_cr == pytest.approx(0.365, abs=0.005)
    assert y2.gwp_cr == pytest.approx(18.25)
    assert y3.gwp_cr == pytest.approx(73.0)
    assert y1.revenue_cr == pytest.approx(0.04, abs=0.005)
    assert y2.revenue_cr == pytest.approx(1.825)
    assert y3.revenue_cr == pytest.approx(7.3)
    assert round(y1.contribution_cr, 2) == -0.86
    assert round(y2.contribution_cr, 2) == -0.68 or round(y2.contribution_cr, 2) == -0.67
    assert round(y3.contribution_cr, 2) == 3.30


def test_year3_at_5pct_yield_is_negative():
    y3 = e.model_table(N, yield_pct=5)[2]
    assert y3.revenue_cr == pytest.approx(3.65)
    assert round(y3.contribution_cr, 2) == -0.35


@pytest.mark.parametrize("yield_pct,expected", [(10, 54_800), (5, 109_600), (15, 36_500)])
def test_breakeven(yield_pct, expected):
    got = e.breakeven_policies(4.0, 20, yield_pct)
    assert abs(got - expected) <= 50


def test_market_scenarios():
    s = e.market_scenarios(N)
    assert s["year1"]["policies"] == pytest.approx(328_000, rel=0.01)
    assert s["year1"]["gwp_cr"] == pytest.approx(239, rel=0.01)
    assert s["year1"]["paytm_cr"] == pytest.approx(24, rel=0.02)
    assert s["year2"]["gwp_cr"] == pytest.approx(599, rel=0.01)
    assert s["year2"]["paytm_cr"] == pytest.approx(60, rel=0.01)
