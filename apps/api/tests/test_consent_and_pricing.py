"""Proves the pitch promises: no silent deduction, voluntary, AI never prices or decides."""
from zera import ai, rules


def _consent(client, mid, kind="policy_terms", granted=True):
    return client.post(f"/api/merchants/{mid}/consents", json={"kind": kind, "granted": granted})


def test_cannot_opt_in_without_consent(client, merchant):
    r = client.post(f"/api/merchants/{merchant['merchant_id']}/policy",
                    json={"acknowledged_total_premium_inr": 7300})
    assert r.status_code == 403


def test_cannot_opt_in_with_wrong_premium_acknowledgement(client, merchant):
    mid = merchant["merchant_id"]
    _consent(client, mid)
    r = client.post(f"/api/merchants/{mid}/policy", json={"acknowledged_total_premium_inr": 100})
    assert r.status_code == 409


def test_opt_in_happy_path_and_total_disclosed(client, merchant):
    mid = merchant["merchant_id"]
    offer = client.get(f"/api/merchants/{mid}/offer").json()["offer"]
    assert offer["total_premium_inr"] == offer["daily_amount_inr"] * offer["cover_period_days"] == 7300
    _consent(client, mid)
    r = client.post(f"/api/merchants/{mid}/policy", json={"acknowledged_total_premium_inr": 7300})
    assert r.status_code == 201 and r.json()["status"] == "active"


def test_withdrawn_consent_blocks_new_policy(client, merchant):
    mid = merchant["merchant_id"]
    _consent(client, mid, granted=True)
    _consent(client, mid, granted=False)
    r = client.post(f"/api/merchants/{mid}/policy", json={"acknowledged_total_premium_inr": 7300})
    assert r.status_code == 403


def test_cancel_is_one_call(client, merchant):
    mid = merchant["merchant_id"]
    _consent(client, mid)
    client.post(f"/api/merchants/{mid}/policy", json={"acknowledged_total_premium_inr": 7300})
    assert client.delete(f"/api/merchants/{mid}/policy").json()["status"] == "cancelled"
    assert client.get(f"/api/merchants/{mid}/policy").json() is None


def test_ineligible_new_shop_rejected(client):
    r = client.post("/api/merchants", json={
        "shop_name": "New Shop", "owner_name": "Asha", "language": "en",
        "shop_age_months": 1, "stock_band": "low", "device_id": "SB-99999"})
    assert r.status_code == 422


def test_passport_is_versioned(client, merchant):
    mid = merchant["merchant_id"] if "merchant_id" in merchant else merchant["id"]
    assert merchant["version"] == 1
    p2 = client.patch(f"/api/merchants/{mid}/passport", json={"stock_band": "high"}).json()
    assert p2["version"] == 2 and p2["stock_band"] == "high"


def test_offer_language_never_uses_banned_words(client, merchant):
    mid = merchant["merchant_id"]
    offer = client.get(f"/api/merchants/{mid}/offer").json()["offer"]
    text = " ".join([offer["notice"], offer["product"], *offer["exclusions"]])
    assert rules.contains_banned_language(text) == []


def test_ai_cannot_inject_price_or_decision_fields():
    dirty = {"loss_type": "fire", "description": "x", "estimated_loss_inr": 100, "confidence": 0.9,
             "premium_inr": 1, "claim_decision": "approved", "payout_inr": 99999}
    clean = ai.sanitize_fnol(dirty)
    assert set(clean) == ai.ALLOWED_FIELDS
    assert "premium_inr" not in clean and "claim_decision" not in clean and "payout_inr" not in clean


def test_ai_module_does_not_import_pricing():
    src = open(ai.__file__, encoding="utf-8").read()
    assert "build_offer" not in src and "settlement_linked_daily_inr" not in src


def test_placeholder_api_key_falls_back_safely(monkeypatch):
    monkeypatch.setenv("ZERA_AI_MODE", "live")
    monkeypatch.setenv("GROQ_API_KEY", "PASTE_YOUR_GROQ_API_KEY_HERE")
    assert ai.has_live_key() is False
    fnol, src = ai.extract_fnol("fire in shop 5000")
    assert src == "demo_rules"
    assert fnol["loss_type"] == "fire"


def test_two_strike_offer_suppression(client, merchant):
    mid = merchant["merchant_id"]
    first = client.get(f"/api/merchants/{mid}/offer").json()
    assert first["suppression"]["suppressed"] is False
    assert first["suppression"]["dismissal_count"] == 0

    d1 = client.post(f"/api/merchants/{mid}/offer/dismiss").json()
    assert d1["dismissal_count"] == 1 and d1["suppressed"] is False

    d2 = client.post(f"/api/merchants/{mid}/offer/dismiss").json()
    assert d2["dismissal_count"] == 2 and d2["suppressed"] is True

    after = client.get(f"/api/merchants/{mid}/offer").json()
    assert after["suppression"]["suppressed"] is True
    assert after["nudge"] is None


def test_consents_status_endpoint_reflects_grant_and_withdrawal(client, merchant):
    mid = merchant["merchant_id"]
    assert client.get(f"/api/merchants/{mid}/consents").json() == {"policy_terms": False, "settlement_data": False}
    _consent(client, mid, kind="settlement_data", granted=True)
    assert client.get(f"/api/merchants/{mid}/consents").json()["settlement_data"] is True
    _consent(client, mid, kind="settlement_data", granted=False)
    assert client.get(f"/api/merchants/{mid}/consents").json()["settlement_data"] is False
