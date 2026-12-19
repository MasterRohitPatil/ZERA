"""Tests JWT authorization, cross-merchant isolation, role guards, headers, and hash-chain audit integrity."""
from zera import auth


def test_merchant_endpoint_requires_token(anon_client):
    seeded = anon_client.post("/api/demo/seed").json()
    mid = seeded["merchant_id"]
    r = anon_client.get(f"/api/merchants/{mid}/passport")
    assert r.status_code == 401


def test_merchant_a_cannot_access_merchant_b(client, merchant):
    other = client.post("/api/merchants", json={
        "shop_name": "Gupta Mart", "owner_name": "Anil Gupta", "language": "en",
        "shop_age_months": 12, "stock_band": "low", "device_id": "SB-99999",
    }).json()
    r = client.get(f"/api/merchants/{other['merchant_id']}/passport")
    assert r.status_code == 403


def test_merchant_cannot_call_insurer_or_ops_routes(client, merchant):
    assert client.get("/api/insurer/claims").status_code == 403
    assert client.get("/api/ops/portfolio").status_code == 403
    assert client.post("/api/demo/tamper-audit").status_code == 403


def test_tampered_jwt_is_rejected(anon_client):
    tok = auth.issue_token("ops")
    bad = tok[:-2] + ("AA" if tok[-2:] != "AA" else "BB")
    r = anon_client.get("/api/ops/portfolio", headers={"Authorization": f"Bearer {bad}"})
    assert r.status_code == 401


def test_demo_auth_can_be_disabled(anon_client, monkeypatch):
    monkeypatch.setenv("ZERA_DEMO_AUTH", "false")
    r = anon_client.post("/api/auth/demo-token", json={"role": "ops"})
    assert r.status_code == 403


def test_security_headers_are_set(anon_client):
    r = anon_client.get("/api/health")
    assert r.status_code == 200
    assert r.headers.get("x-content-type-options") == "nosniff"
    assert r.headers.get("x-frame-options") == "DENY"


def test_hash_chained_audit_verifies_and_detects_tamper(client, merchant, ops_headers):
    ok = client.get("/api/audit/verify").json()
    assert ok["valid"] is True and ok["checked_rows"] >= 1

    tamper = client.post("/api/demo/tamper-audit", headers=ops_headers)
    assert tamper.status_code == 200
    tampered_id = tamper.json()["tampered_id"]

    broken = client.get("/api/audit/verify").json()
    assert broken["valid"] is False
    assert broken["broken_at_id"] == tampered_id


def test_merchant_login_by_phone_and_id(anon_client):
    anon_client.post("/api/demo/seed")
    by_phone = anon_client.post("/api/auth/login", json={"identifier": "+91 9823040821"})
    assert by_phone.status_code == 200 and by_phone.json()["merchant_id"] == "mer_demo_sharma"
    assert by_phone.json()["access_token"]

    by_digits = anon_client.post("/api/auth/login", json={"identifier": "98230-40821"})
    assert by_digits.status_code == 200 and by_digits.json()["merchant_id"] == "mer_demo_sharma"

    by_id = anon_client.post("/api/auth/login", json={"identifier": "mer_demo_sharma"})
    assert by_id.status_code == 200

    missing = anon_client.post("/api/auth/login", json={"identifier": "9999999999"})
    assert missing.status_code == 404
