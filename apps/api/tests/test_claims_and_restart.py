"""Voice report -> FNOL -> insurer acknowledgement -> device restart."""
from zera import ai


def _active(client, mid):
    client.post(f"/api/merchants/{mid}/consents", json={"kind": "policy_terms", "granted": True})
    client.post(f"/api/merchants/{mid}/policy", json={"acknowledged_total_premium_inr": 7300})


def test_demo_extractor_hindi_fire():
    f, src = ai.extract_fnol(ai.SAMPLE_TRANSCRIPTS["fire_hi"])
    assert src == "demo_rules" and f["loss_type"] == "fire" and f["estimated_loss_inr"] == 50000


def test_demo_extractor_device_theft_english():
    f, _ = ai.extract_fnol(ai.SAMPLE_TRANSCRIPTS["device_theft_en"])
    assert f["loss_type"] == "device_theft" and f["estimated_loss_inr"] == 4000


def test_demo_extractor_marathi_stock_damage():
    f, src = ai.extract_fnol(ai.SAMPLE_TRANSCRIPTS["stock_water_mr"])
    assert src == "demo_rules"
    assert f["loss_type"] == "stock_damage"
    assert f["estimated_loss_inr"] == 30000


def test_claim_requires_active_policy(client, merchant):
    r = client.post(f"/api/merchants/{merchant['merchant_id']}/claims/draft", json={"transcript": "fire in shop 5000"})
    assert r.status_code == 403


def test_draft_is_prefilled_from_passport(client, merchant):
    mid = merchant["merchant_id"]
    _active(client, mid)
    d = client.post(f"/api/merchants/{mid}/claims/draft", json={"transcript": ai.SAMPLE_TRANSCRIPTS["fire_hi"]}).json()
    assert d["prefill"]["shop_name"] == "Sharma Kirana" and d["prefill"]["device_id"] == "SB-12345"
    assert d["fnol"]["loss_type"] == "fire"
    assert "premium_inr" not in d["fnol"]


def test_vague_report_is_flagged_for_review(client, merchant):
    mid = merchant["merchant_id"]
    _active(client, mid)
    d = client.post(f"/api/merchants/{mid}/claims/draft", json={"transcript": "something happened"}).json()
    assert d["needs_review"] is True


def test_submit_returns_ack_and_never_a_payout(client, merchant):
    mid = merchant["merchant_id"]
    _active(client, mid)
    r = client.post(f"/api/merchants/{mid}/claims", json={
        "loss_type": "fire", "description": "fire at night", "estimated_loss_inr": 50000}).json()
    assert r["insurer_ref"].startswith("ACK-") and r["status"] == "acknowledged_by_insurer"
    assert "payout" not in str(r).lower() and "approved" not in str(r).lower()
    assert r["restart"] is None


def test_submit_rejects_missing_required_fields(client, merchant):
    mid = merchant["merchant_id"]
    _active(client, mid)
    r = client.post(f"/api/merchants/{mid}/claims", json={"loss_type": "fire", "description": "x"})
    assert r.status_code == 422


def test_device_theft_triggers_backup_qr_and_ticket(client, merchant):
    mid = merchant["merchant_id"]
    _active(client, mid)
    r = client.post(f"/api/merchants/{mid}/claims", json={
        "loss_type": "device_theft", "description": "soundbox stolen", "estimated_loss_inr": 4000}).json()
    rs = r["restart"]
    assert rs["backup_qr_payload"].startswith("upi://pay") and rs["status"] == "requested"
    assert "capacity" in rs["eta_note"].lower()


def test_activity_band_needs_data_consent(client, merchant):
    mid = merchant["merchant_id"]
    assert client.get(f"/api/merchants/{mid}/activity").json()["band"] is None


def test_economics_endpoint_matches_pitch(client):
    e = client.get("/api/economics").json()
    assert 54_000 < e["breakeven_policies"] < 55_500
    assert e["years"][2]["contribution_cr"] > 3


def test_economics_device_logistics_sensitivity(client):
    e = client.get("/api/economics?device_cost_inr=1200&device_loss_rate_pct=5").json()
    sens = e["device_logistics_sensitivity"]
    assert sens["year3_replacements"] == 5000
    assert sens["year3_logistics_cost_cr"] == 0.6
    assert sens["adjusted_year3_contribution_cr"] == 2.7


def test_seeded_demo_merchant_csv_activity_and_audit(client):
    seeded = client.post("/api/demo/seed").json()
    mid = seeded["merchant_id"]
    client.headers.update({"Authorization": f"Bearer {seeded['access_token']}"})
    assert mid == "mer_demo_sharma"
    # Before settlement consent, band is blocked
    assert client.get(f"/api/merchants/{mid}/activity").json()["band"] is None
    # After settlement consent, reads 30-day synthetic settlements.csv
    client.post(f"/api/merchants/{mid}/consents", json={"kind": "settlement_data", "granted": True})
    act = client.get(f"/api/merchants/{mid}/activity").json()
    assert act["band"] == "mid" and act["days_used"] == 30 and act["synthetic"] is True
    # Withdrawing consent immediately stops activity band access
    client.post(f"/api/merchants/{mid}/consents", json={"kind": "settlement_data", "granted": False})
    assert client.get(f"/api/merchants/{mid}/activity").json()["band"] is None
    # Audit log captures all events
    events = [row["event"] for row in client.get(f"/api/merchants/{mid}/audit").json()]
    assert "passport_created" in events and "consent_settlement_data_withdrawn" in events


def test_newly_onboarded_merchant_activity_fallback_and_reset(client, merchant):
    mid = merchant["merchant_id"]
    client.post(f"/api/merchants/{mid}/consents", json={"kind": "settlement_data", "granted": True})
    act = client.get(f"/api/merchants/{mid}/activity").json()
    assert act["band"] == "mid" and act["days_used"] == 30 and act["synthetic"] is True
    reset = client.post("/api/demo/reset").json()
    assert reset["merchant_id"] == "mer_demo_sharma"


def test_pilot_endpoint_returns_synthetic_ab_arms(client):
    p = client.get("/api/pilot").json()
    assert p["targets"]["duration_days"]["value"] == 45
    assert p["cohort"]["synthetic"] is True
    assert len(p["cohort"]["arms"]) == 2
    assert p["cohort"]["arms"][1]["day60_active_pct"] >= p["targets"]["kill_retention_day60_pct"]["value"]


def test_settlement_series_is_gated_by_dpdp_consent(client):
    seeded = client.post("/api/demo/seed").json()
    mid = seeded["merchant_id"]
    client.headers.update({"Authorization": f"Bearer {seeded['access_token']}"})
    before = client.get(f"/api/merchants/{mid}/settlements").json()
    assert before["consented"] is False and before["days"] == []

    client.post(f"/api/merchants/{mid}/consents", json={"kind": "settlement_data", "granted": True})
    after = client.get(f"/api/merchants/{mid}/settlements").json()
    assert after["consented"] is True and len(after["days"]) == 30

    client.post(f"/api/merchants/{mid}/consents", json={"kind": "settlement_data", "granted": False})
    withdrawn = client.get(f"/api/merchants/{mid}/settlements").json()
    assert withdrawn["consented"] is False and withdrawn["days"] == []
