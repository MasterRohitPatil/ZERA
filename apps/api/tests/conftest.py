import os
import tempfile

import pytest
from fastapi.testclient import TestClient

# Isolated DB + keyless demo mode for every test run.
os.environ["ZERA_TESTING"] = "1"
os.environ["ZERA_DB"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["ZERA_AI_MODE"] = "demo"
os.environ.pop("GROQ_API_KEY", None)

from zera import db  # noqa: E402
from zera.main import app  # noqa: E402


@pytest.fixture()
def client():
    db.reset_db()
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def merchant(client):
    r = client.post("/api/merchants", json={
        "shop_name": "Sharma Kirana", "owner_name": "Ramesh Sharma", "language": "hi",
        "shop_age_months": 24, "stock_band": "mid", "device_id": "SB-12345"})
    assert r.status_code == 201
    return r.json()
