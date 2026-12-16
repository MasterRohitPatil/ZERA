"""Assistive AI. It transcribes and structures; it NEVER sets prices or decides claims.

ZERA_AI_MODE=demo (default): deterministic, keyless, works offline.
ZERA_AI_MODE=live: Groq Whisper (speech-to-text) + Groq LLM (JSON extraction), needs GROQ_API_KEY.
If live mode fails for any reason we fall back to demo extraction and flag the result.
"""
from __future__ import annotations

from datetime import date
import json
import os
import re

import httpx

from .rules import RULES

GROQ_BASE = "https://api.groq.com/openai/v1"

# Fields the model is allowed to produce. Anything else is dropped (see sanitize_fnol).
ALLOWED_FIELDS = {"loss_type", "loss_date", "description", "estimated_loss_inr", "confidence"}

LOSS_KEYWORDS = {
    "device_theft": ["soundbox", "साउंडबॉक्स", "साउंड बॉक्स", "device", "डिवाइस"],
    "fire": ["fire", "आग", "जल", "burnt", "burn"],
    "theft": ["theft", "stolen", "chori", "चोरी", "चोर", "robbery"],
    "stock_damage": ["water", "पानी", "flood", "बाढ़", "rain", "बारिश", "damage", "खराब", "rat", "चूहे", "spoil",
                     "पाऊस", "पाणी", "नुकसान"],
}

SAMPLE_TRANSCRIPTS = {
    "fire_hi": "कल रात दुकान में आग लग गई, करीब पचास हज़ार का माल जल गया।",
    "device_theft_en": "My soundbox was stolen from the counter yesterday night, around 4000 rupees.",
    "stock_water_en": "Rain water entered the shop and damaged rice and sugar, loss about 30000 rupees.",
    "stock_water_mr": "पावसाचे पाणी दुकानात शिरले आणि तांदूळ व साखर खराब झाली, अंदाजे तीस हजार रुपयांचे नुकसान झाले.",
}


def mode() -> str:
    return os.environ.get("ZERA_AI_MODE", "demo").lower()


def _hindi_number(text: str) -> int | None:
    words = {"हज़ार": 1000, "हजार": 1000, "thousand": 1000, "लाख": 100000, "lakh": 100000, "lac": 100000}
    nums = {"एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "दस": 10, "दहा": 10,
            "बीस": 20, "वीस": 20, "तीस": 30, "चालीस": 40, "चाळीस": 40, "पचास": 50, "पन्नास": 50,
            "साठ": 60, "सत्तर": 70, "अस्सी": 80, "नब्बे": 90}
    for w, mult in words.items():
        m = re.search(rf"(\d+(?:\.\d+)?)\s*{w}", text, re.I)
        if m:
            return int(float(m.group(1)) * mult)
        for nw, nv in nums.items():
            if re.search(rf"{nw}\s*{w}", text):
                return nv * mult
    return None


def demo_extract(transcript: str) -> dict:
    """Keyword/number extractor. Deliberately simple and auditable."""
    t = transcript.lower()
    loss_type, hits = "stock_damage", 0
    for lt, kws in LOSS_KEYWORDS.items():
        n = sum(1 for k in kws if k in t)
        if n > hits:
            loss_type, hits = lt, n
    if loss_type == "device_theft" and not any(k in t for k in LOSS_KEYWORDS["theft"]):
        loss_type = "device_damage"
    amount = _hindi_number(transcript)
    if amount is None:
        m = re.search(r"(\d[\d,]*)", transcript)
        amount = int(m.group(1).replace(",", "")) if m else None
    confidence = 0.5 + 0.15 * min(hits, 2) + (0.15 if amount else 0.0)
    return {
        "loss_type": loss_type,
        "loss_date": None,
        "description": transcript.strip(),
        "estimated_loss_inr": amount,
        "confidence": round(min(confidence, 0.95), 2),
    }


def sanitize_fnol(raw: dict) -> dict:
    """Hard guard: drop any field outside the schema (e.g. premium, decision, payout)."""
    out = {k: raw.get(k) for k in ALLOWED_FIELDS}
    if out["loss_type"] not in RULES["claims"]["loss_types"]:
        out["loss_type"] = "stock_damage"
        out["confidence"] = min(float(out.get("confidence") or 0), 0.4)
    try:
        amt = out.get("estimated_loss_inr")
        out["estimated_loss_inr"] = int(amt) if amt is not None and int(amt) >= 0 else None
    except (TypeError, ValueError):
        out["estimated_loss_inr"] = None
    try:
        out["confidence"] = max(0.0, min(1.0, float(out.get("confidence") or 0)))
    except (TypeError, ValueError):
        out["confidence"] = 0.0
    out["description"] = str(out.get("description") or "")[:1000]
    return out


def get_api_key() -> str | None:
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key or key.startswith(("PASTE_", "your_")):
        return None
    return key


def has_live_key() -> bool:
    return get_api_key() is not None


def _groq_headers() -> dict:
    return {"Authorization": f"Bearer {get_api_key()}"}


def transcribe(audio: bytes, filename: str, language: str | None) -> tuple[str, str]:
    """Returns (transcript, source). Only live mode accepts real audio."""
    if mode() == "live" and has_live_key():
        try:
            asr_model = os.environ.get("ZERA_ASR_MODEL", "whisper-large-v3-turbo")
            data = {"model": asr_model, "response_format": "json"}
            if language:
                data["language"] = language
            r = httpx.post(f"{GROQ_BASE}/audio/transcriptions", headers=_groq_headers(),
                           files={"file": (filename, audio)}, data=data, timeout=30)
            r.raise_for_status()
            return r.json()["text"], "groq_whisper"
        except Exception:
            pass
    return "", "unavailable"


def _llm_extract(transcript: str) -> dict:
    primary_model = os.environ.get("ZERA_LLM_MODEL", "openai/gpt-oss-120b")
    fallback_model = "openai/gpt-oss-20b"
    schema = {
        "type": "object",
        "properties": {
            "loss_type": {"type": "string", "enum": RULES["claims"]["loss_types"]},
            "loss_date": {"type": ["string", "null"], "description": "ISO date YYYY-MM-DD if stated, else null"},
            "description": {"type": "string"},
            "estimated_loss_inr": {"type": ["integer", "null"]},
            "confidence": {"type": "number"},
        },
        "required": ["loss_type", "loss_date", "description", "estimated_loss_inr", "confidence"],
        "additionalProperties": False,
    }
    models_to_try = [primary_model] if primary_model == fallback_model else [primary_model, fallback_model]
    last_exc: Exception | None = None
    for model_name in models_to_try:
        body = {
            "model": model_name,
            "temperature": 0,
            "messages": [
                {"role": "system", "content": (
                    f"Today's date is {date.today().isoformat()}. "
                    "Extract a first notice of loss from a shopkeeper's spoken report "
                    "(Hindi, Marathi or English). Output JSON only. Do not invent facts; use null when unknown. "
                    "Do not comment on coverage, price or claim approval."
                )},
                {"role": "user", "content": transcript},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {"name": "fnol", "strict": True, "schema": schema},
            },
        }
        try:
            r = httpx.post(f"{GROQ_BASE}/chat/completions", headers=_groq_headers(), json=body, timeout=30)
            r.raise_for_status()
            return json.loads(r.json()["choices"][0]["message"]["content"])
        except httpx.HTTPStatusError as exc:
            last_exc = exc
    assert last_exc is not None
    raise last_exc


def extract_fnol(transcript: str) -> tuple[dict, str]:
    """Returns (sanitized_fnol, source)."""
    if mode() == "live" and has_live_key():
        try:
            return sanitize_fnol(_llm_extract(transcript)), "groq_llm"
        except Exception:
            return sanitize_fnol(demo_extract(transcript)), "demo_fallback"
    return sanitize_fnol(demo_extract(transcript)), "demo_rules"
