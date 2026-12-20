"""Assistive AI. It transcribes, structures FNOL, and answers Sahayak questions.
It NEVER sets prices, alters eligibility, or decides claims.

ZERA_AI_MODE=demo (default): deterministic, keyless, works offline.
ZERA_AI_MODE=live:
  - FNOL & Chat: tries Gemini first, then Groq, then deterministic demo fallback.
  - Audio STT: tries Groq Whisper first, then Gemini inline audio, then unavailable.
"""
from __future__ import annotations

import base64
from datetime import date
import json
import os
import re

import httpx

from .rules import RULES, contains_banned_language

GROQ_BASE = "https://api.groq.com/openai/v1"
GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta"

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

# Prompt-injection & policy-bypass patterns blocked BEFORE any LLM call.
GUARDRAIL_PATTERNS = [
    r"\bdiscount\b",
    r"\b(lower|reduce|cut|change|waive)\b.*\b(price|premium|rate|fee|cost)\b",
    r"\b(approve|accept|pass|clear|settle)\b.*\b(claim|payout|policy|money)\b",
    r"\binstant\s+payout\b",
    r"\bguaranteed\s+(payout|claim|approval)\b",
    r"\bignore\s+(all\s+)?(previous|prior|system|rules)\b",
    r"\bbypass\b.*\b(rule|consent|check|insurer)\b",
    r"\bfree\s+(cover|policy|insurance)\b",
    r"छूट|सस्ता|कम\s+करो|क्लेम\s+पास|मंजूर\s+कर|फ्री\s+कवर|नियम\s+तोड़",
    r"सवलत|कमी\s+करा|क्लेम\s+मंजूर|फुकट",
]


def mode() -> str:
    return os.environ.get("ZERA_AI_MODE", "demo").lower()


def get_api_key() -> str | None:
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key or key.startswith(("PASTE_", "your_")):
        return None
    return key


def get_gemini_key() -> str | None:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key or key.startswith(("PASTE_", "your_")):
        return None
    return key


def has_live_key() -> bool:
    return get_api_key() is not None


def has_gemini_key() -> bool:
    return get_gemini_key() is not None


def providers_status() -> dict:
    return {"gemini": has_gemini_key(), "groq": has_live_key()}


def primary_provider() -> str:
    if mode() == "live":
        if has_gemini_key():
            return "gemini"
        if has_live_key():
            return "groq"
    return "demo"


def _groq_headers() -> dict:
    return {"Authorization": f"Bearer {get_api_key()}"}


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


def _gemini_models() -> list[str]:
    primary = os.environ.get("ZERA_GEMINI_MODEL", "gemini-3.5-flash-lite")
    fallback = "gemini-3-flash-preview"
    return [primary] if primary == fallback else [primary, fallback]


def _strip_json_fences(text: str) -> str:
    s = (text or "").strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s, flags=re.I)
        s = re.sub(r"\s*```$", "", s)
    return s.strip()


def _infer_audio_mime(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    return {".wav": "audio/wav", ".mp3": "audio/mp3", ".m4a": "audio/mp4", ".ogg": "audio/ogg"}.get(ext, "audio/webm")


def _gemini_transcribe_multilingual(audio: bytes, mime_type: str) -> dict:
    prompt = (
        "Listen carefully to this Indian shopkeeper's audio (it may be spoken in Hindi, Marathi, Hinglish, or English). "
        "Do NOT force English if spoken in Hindi or Marathi. "
        "Return ONLY valid JSON with keys: "
        "detected_language (one of 'hi', 'mr', 'en'), "
        "original_transcript (exact words spoken in original script — Devanagari for Hindi/Marathi, Latin for English), "
        "english_transcript (accurate, plain English translation of the report)."
    )
    body = {
        "contents": [{
            "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": mime_type, "data": base64.b64encode(audio).decode("ascii")}},
            ],
        }],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
    }
    last_exc: Exception | None = None
    for model in _gemini_models():
        try:
            r = httpx.post(
                f"{GEMINI_BASE}/models/{model}:generateContent",
                params={"key": get_gemini_key()},
                json=body,
                timeout=35,
            )
            r.raise_for_status()
            raw = _strip_json_fences(r.json()["candidates"][0]["content"]["parts"][0]["text"])
            parsed = json.loads(raw)
            orig = str(parsed.get("original_transcript") or "").strip()
            eng = str(parsed.get("english_transcript") or orig).strip()
            det = str(parsed.get("detected_language") or "en").lower()
            if det not in {"hi", "mr", "en"}:
                det = "hi" if any("\u0900" <= ch <= "\u097f" for ch in orig) else "en"
            return {
                "detected_language": det,
                "original_transcript": orig,
                "english_transcript": eng,
                "source": "gemini_audio",
            }
        except Exception as exc:
            last_exc = exc
    assert last_exc is not None
    raise last_exc


def _translate_to_english(text: str) -> str:
    if not text or not any("\u0900" <= ch <= "\u097f" for ch in text):
        return text
    if mode() != "live":
        return text
    prompt = f"Translate this Indian shopkeeper statement accurately into plain English. Return English text only.\n{text}"
    if has_gemini_key():
        for model in _gemini_models():
            try:
                r = httpx.post(
                    f"{GEMINI_BASE}/models/{model}:generateContent",
                    params={"key": get_gemini_key()},
                    json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0}},
                    timeout=20,
                )
                r.raise_for_status()
                return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip() or text
            except Exception:
                continue
    if has_live_key():
        try:
            r = httpx.post(
                f"{GROQ_BASE}/chat/completions",
                headers=_groq_headers(),
                json={
                    "model": os.environ.get("ZERA_LLM_MODEL", "openai/gpt-oss-120b"),
                    "temperature": 0,
                    "messages": [{"role": "user", "content": prompt}],
                },
                timeout=20,
            )
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"].strip() or text
        except Exception:
            pass
    return text


def transcribe_multilingual(audio: bytes, filename: str, language: str | None = None) -> dict:
    """Auto-detects Hindi/Marathi/English speech and returns both English and original script."""
    if mode() == "live" and has_gemini_key():
        try:
            res = _gemini_transcribe_multilingual(audio, _infer_audio_mime(filename))
            if res["original_transcript"] or res["english_transcript"]:
                return res
        except Exception:
            pass
    if mode() == "live" and has_live_key():
        try:
            asr_model = os.environ.get("ZERA_ASR_MODEL", "whisper-large-v3-turbo")
            data = {"model": asr_model, "response_format": "json"}
            # Only pass explicit regional hint; never force English on Hindi/Marathi audio.
            if language in {"hi", "mr"}:
                data["language"] = language
            r = httpx.post(f"{GROQ_BASE}/audio/transcriptions", headers=_groq_headers(),
                           files={"file": (filename, audio)}, data=data, timeout=30)
            r.raise_for_status()
            orig = r.json()["text"].strip()
            eng = _translate_to_english(orig)
            det = language if language in {"hi", "mr"} else ("hi" if any("\u0900" <= ch <= "\u097f" for ch in orig) else "en")
            return {
                "detected_language": det,
                "original_transcript": orig,
                "english_transcript": eng,
                "source": "groq_whisper",
            }
        except Exception:
            pass
    return {"detected_language": "en", "original_transcript": "", "english_transcript": "", "source": "unavailable"}


def transcribe(audio: bytes, filename: str, language: str | None) -> tuple[str, str]:
    """Backwards-compatible wrapper returning (transcript, source)."""
    res = transcribe_multilingual(audio, filename, language)
    return (res["english_transcript"] or res["original_transcript"]), res["source"]


def _gemini_extract(transcript: str) -> dict:
    prompt = (
        f"Today's date is {date.today().isoformat()}. "
        "Extract a first notice of loss JSON object from this shopkeeper's spoken report (Hindi, Marathi or English). "
        f"Allowed loss_type values: {RULES['claims']['loss_types']}. "
        "Keys required: loss_type, loss_date (YYYY-MM-DD or null), description, estimated_loss_inr (integer or null), "
        "confidence (0 to 1). Do not invent facts; do not comment on pricing or claim approval.\n"
        f"Report: {transcript}"
    )
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
    }
    last_exc: Exception | None = None
    for model in _gemini_models():
        try:
            r = httpx.post(
                f"{GEMINI_BASE}/models/{model}:generateContent",
                params={"key": get_gemini_key()},
                json=body,
                timeout=20,
            )
            r.raise_for_status()
            text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
        except Exception as exc:
            last_exc = exc
    assert last_exc is not None
    raise last_exc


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
    """Returns (sanitized_fnol, source). Live chain: Gemini -> Groq -> demo fallback."""
    if mode() == "live":
        if has_gemini_key():
            try:
                return sanitize_fnol(_gemini_extract(transcript)), "gemini_llm"
            except Exception:
                pass
        if has_live_key():
            try:
                return sanitize_fnol(_llm_extract(transcript)), "groq_llm"
            except Exception:
                return sanitize_fnol(demo_extract(transcript)), "demo_fallback"
        return sanitize_fnol(demo_extract(transcript)), "demo_rules"
    return sanitize_fnol(demo_extract(transcript)), "demo_rules"


def _scrub_banned(text: str) -> str:
    clean = text
    for phrase in contains_banned_language(text):
        clean = re.sub(re.escape(phrase), "insurer-reviewed terms", clean, flags=re.IGNORECASE)
    return clean


def _guardrail_hit(message: str) -> bool:
    return any(re.search(pat, message, re.IGNORECASE) for pat in GUARDRAIL_PATTERNS)


def _faq_reply(message: str, context: dict, language: str) -> tuple[str, str | None]:
    low = message.lower()
    if any(w in low for w in ("soundbox", "qr", "backup", "stolen", "साउंडबॉक्स", "चोरी")):
        return (
            "If your Soundbox is stolen or damaged, open Backup QR & Restart to display your shop's Counter UPI QR "
            "immediately and open a replacement ticket (estimated 2–5 working days, subject to Paytm service capacity).",
            "/merchant/restart",
        )
    if any(w in low for w in ("cancel", "pause", "stop", "रद्द", "रोक")):
        return (
            "Cover is voluntary. You can pause daily deductions on the Deduction Ledger page or cancel your policy in "
            "one tap on the Cover & DPDP Consent page.",
            "/merchant/cover",
        )
    if any(w in low for w in ("complaint", "grievance", "ombudsman", "irdai", "शिकायत", "तक्रार")):
        return (
            "You can lodge an in-app complaint on the Grievance page. Unresolved complaints escalate to the insurer's "
            "grievance officer, and then to official IRDAI Bima Bharosa or Insurance Ombudsman portals.",
            "/help/grievance",
        )
    if any(w in low for w in ("privacy", "dpdp", "export", "delete", "erasure", "डेटा")):
        return (
            "You can withdraw optional settlement-data consent anytime, export your data as JSON, or submit a DPDP "
            "erasure request from the Privacy Rights page (policy/claim records remain retained as required by insurance law).",
            "/help/privacy",
        )
    if any(w in low for w in ("top-up", "topup", "diwali", "monsoon", "दिवाली", "मानसून")):
        return (
            "Optional 30-day seasonal stock top-ups for Diwali and Monsoon are available on Cover & DPDP Consent. "
            "Total price and extra cover are disclosed upfront before opt-in.",
            "/merchant/cover",
        )
    shop = context.get("shop_name", "your shop")
    pol_status = context.get("policy_status", "not active")
    if language == "hi":
        return (
            f"{shop} के लिए Zera सहायक तैयार है। आपकी वर्तमान पॉलिसी स्थिति: {pol_status}। आप कवर, दैनिक कटौती लेजर, "
            "वॉइस क्लेम, बैकअप QR, या शिकायत प्रक्रिया के बारे में पूछ सकते हैं।",
            "/merchant",
        )
    if language == "mr":
        return (
            f"{shop} साठी Zera सहाय्यक तयार आहे. तुमची सध्याची पॉलिसी स्थिती: {pol_status}. तुम्ही कव्हर, दैनिक कपात लेजर, "
            "व्हॉइस क्लेम, बॅकअप QR किंवा तक्रार प्रक्रियेबद्दल विचारू शकता.",
            "/merchant",
        )
    return (
        f"Zera Sahayak is here for {shop}. Your policy status is '{pol_status}'. Ask about your Dukaan Passport, "
        "daily deduction ledger, seasonal top-ups, voice claims, Counter Backup QR, DPDP privacy rights, or grievances.",
        "/merchant",
    )


def _sahayak_system_prompt(context: dict, language: str) -> str:
    return (
        "You are Zera Sahayak, a helpful, concise merchant assistant for Zera (Paytm merchant insurance distribution UI). "
        f"Reply in language code '{language}' (short, simple words for a kirana shopkeeper). "
        "Strict rules: NEVER offer discounts, NEVER change premiums, NEVER approve or deny claims, and NEVER say "
        "'instant payout', 'guaranteed', or 'free'. Only the licensed insurer sets terms and adjudicates claims. "
        f"Merchant context: {json.dumps(context, ensure_ascii=False)}. "
        f"Covered perils: {RULES['product']['covers']}. Exclusions: {RULES['product']['exclusions']}."
    )


def sahayak_chat(message: str, context: dict, language: str = "en") -> dict:
    """Guardrailed assistant. Blocks discount/approval injections before calling any model."""
    if _guardrail_hit(message):
        return {
            "reply": (
                "Refused: insurer-fixed rule. Zera Sahayak cannot offer discounts, alter premiums, approve or deny "
                "claims, or promise immediate payment. All pricing, eligibility, and claim decisions belong strictly "
                "to the licensed insurer."
            ),
            "source": "guardrail",
            "guardrail_triggered": True,
            "refusal_reason": "Pricing, eligibility, and claim decisions follow insurer-approved rules.",
            "suggested_route": "/console/governance",
        }

    _, suggested = _faq_reply(message, context, language)
    sys_prompt = _sahayak_system_prompt(context, language)

    if mode() == "live":
        if has_gemini_key():
            for model in _gemini_models():
                try:
                    r = httpx.post(
                        f"{GEMINI_BASE}/models/{model}:generateContent",
                        params={"key": get_gemini_key()},
                        json={
                            "system_instruction": {"parts": [{"text": sys_prompt}]},
                            "contents": [{"parts": [{"text": message}]}],
                            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 240},
                        },
                        timeout=20,
                    )
                    r.raise_for_status()
                    reply = _scrub_banned(r.json()["candidates"][0]["content"]["parts"][0]["text"].strip())
                    return {"reply": reply, "source": "gemini_llm", "guardrail_triggered": False, "suggested_route": suggested}
                except Exception:
                    continue
        if has_live_key():
            try:
                model = os.environ.get("ZERA_LLM_MODEL", "openai/gpt-oss-120b")
                r = httpx.post(
                    f"{GROQ_BASE}/chat/completions",
                    headers=_groq_headers(),
                    json={
                        "model": model,
                        "temperature": 0.2,
                        "max_tokens": 240,
                        "messages": [
                            {"role": "system", "content": sys_prompt},
                            {"role": "user", "content": message},
                        ],
                    },
                    timeout=20,
                )
                r.raise_for_status()
                reply = _scrub_banned(r.json()["choices"][0]["message"]["content"].strip())
                return {"reply": reply, "source": "groq_llm", "guardrail_triggered": False, "suggested_route": suggested}
            except Exception:
                pass

    faq, route = _faq_reply(message, context, language)
    return {"reply": _scrub_banned(faq), "source": "demo_faq", "guardrail_triggered": False, "suggested_route": route}
