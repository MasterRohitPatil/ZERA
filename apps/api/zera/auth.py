"""Lightweight signed HMAC-SHA256 JWT auth, role checks, and rate limiting. Zero extra deps."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import Depends, Header, HTTPException

VALID_ROLES = {"merchant", "insurer", "ops"}
TOKEN_TTL_SECONDS = 8 * 3600

_SECRET_FILE = Path(__file__).resolve().parents[1] / ".jwt_secret"
_RUNTIME_SECRET = secrets.token_hex(32)
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def _secret() -> bytes:
    env_secret = os.environ.get("ZERA_JWT_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    if os.environ.get("ZERA_TESTING") == "1":
        return _RUNTIME_SECRET.encode("utf-8")
    try:
        if _SECRET_FILE.exists():
            saved = _SECRET_FILE.read_text(encoding="utf-8").strip()
            if saved:
                return saved.encode("utf-8")
        generated = secrets.token_hex(32)
        _SECRET_FILE.write_text(generated, encoding="utf-8")
        return generated.encode("utf-8")
    except OSError:
        return _RUNTIME_SECRET.encode("utf-8")


def demo_auth_enabled() -> bool:
    return os.environ.get("ZERA_DEMO_AUTH", "true").strip().lower() == "true"


def _b64u_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64u_decode(data: str) -> bytes:
    pad = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + pad)


def issue_token(role: str, merchant_id: str | None = None, ttl_seconds: int = TOKEN_TTL_SECONDS) -> str:
    if role not in VALID_ROLES:
        raise ValueError(f"Unsupported role: {role}")
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {"role": role, "merchant_id": merchant_id, "iat": now, "exp": now + ttl_seconds}
    h_b64 = _b64u_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    p_b64 = _b64u_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{h_b64}.{p_b64}".encode("ascii")
    sig = hmac.new(_secret(), signing_input, hashlib.sha256).digest()
    return f"{h_b64}.{p_b64}.{_b64u_encode(sig)}"


def verify_token(token: str) -> dict:
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Malformed authentication token")
    h_b64, p_b64, s_b64 = parts
    signing_input = f"{h_b64}.{p_b64}".encode("ascii")
    expected = hmac.new(_secret(), signing_input, hashlib.sha256).digest()
    try:
        actual = _b64u_decode(s_b64)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid token encoding") from exc
    if not hmac.compare_digest(expected, actual):
        raise HTTPException(status_code=401, detail="Invalid authentication token signature")
    try:
        payload = json.loads(_b64u_decode(p_b64).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid token payload") from exc
    if payload.get("exp", 0) < int(time.time()):
        raise HTTPException(status_code=401, detail="Authentication token expired")
    if payload.get("role") not in VALID_ROLES:
        raise HTTPException(status_code=401, detail="Invalid token role")
    return payload


def get_actor(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required (Bearer token missing)")
    token = authorization[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Authentication token empty")
    return verify_token(token)


def require_merchant_access(mid: str, actor: dict) -> None:
    role = actor.get("role")
    if role == "ops":
        return
    if role == "merchant" and actor.get("merchant_id") == mid:
        return
    raise HTTPException(
        status_code=403,
        detail="Access denied: merchant token cannot access another merchant's records",
    )


def require_role(*allowed: str):
    def _dep(actor: dict = Depends(get_actor)) -> dict:
        if actor.get("role") not in allowed:
            raise HTTPException(
                status_code=403,
                detail=f"Access denied: requires role in {', '.join(allowed)}",
            )
        return actor
    return _dep


def check_rate_limit(key: str, limit: int = 40, window_s: int = 60, force: bool = False) -> None:
    if not force and os.environ.get("ZERA_TESTING") == "1":
        return
    now = time.monotonic()
    q = _RATE_BUCKETS[key]
    cutoff = now - window_s
    while q and q[0] < cutoff:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(status_code=429, detail="Rate limit exceeded; please retry shortly")
    q.append(now)
