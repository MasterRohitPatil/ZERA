"""HTTP layer. Thin: validate input, call services, map DomainError to HTTP status."""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import ai, db, economics, rules, services


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init_db()
    yield


app = FastAPI(title="Zera API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(services.DomainError)
async def domain_error_handler(_, exc: services.DomainError):
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=exc.status, content={"detail": str(exc)})


Band = Literal["low", "mid", "high"]


class OnboardIn(BaseModel):
    shop_name: str = Field(min_length=2, max_length=80)
    owner_name: str = Field(min_length=2, max_length=80)
    language: Literal["hi", "mr", "en"] = "hi"
    shop_age_months: int = Field(ge=0, le=1200)
    stock_band: Band
    device_id: str = Field(min_length=4, max_length=40)


class PassportUpdateIn(BaseModel):
    stock_band: Band | None = None
    device_id: str | None = Field(default=None, min_length=4, max_length=40)


class ConsentIn(BaseModel):
    kind: Literal["policy_terms", "settlement_data"]
    granted: bool


class OptInIn(BaseModel):
    acknowledged_total_premium_inr: int


class DraftIn(BaseModel):
    transcript: str = Field(min_length=3, max_length=2000)


class FnolIn(BaseModel):
    loss_type: str
    loss_date: str | None = None
    description: str = Field(max_length=1000)
    estimated_loss_inr: int | None = Field(default=None, ge=0)
    confidence: float = 1.0   # merchant-confirmed


@app.get("/api/health")
def health():
    return {"ok": True, "ai_mode": ai.mode(), "live_key_present": ai.has_live_key()}


@app.post("/api/merchants", status_code=201)
def onboard(body: OnboardIn):
    return services.create_merchant_with_passport(**body.model_dump())


@app.get("/api/merchants/{mid}/passport")
def passport(mid: str):
    return services.get_passport(mid)


@app.patch("/api/merchants/{mid}/passport")
def passport_update(mid: str, body: PassportUpdateIn):
    return services.update_passport(mid, body.stock_band, body.device_id)


@app.get("/api/merchants/{mid}/offer")
def offer(mid: str):
    suppression = services.offer_suppression(mid)
    nudge = None if suppression["suppressed"] else services.seasonal_nudge()
    return {"offer": services.get_offer(mid), "nudge": nudge, "suppression": suppression}


@app.post("/api/merchants/{mid}/offer/dismiss")
def offer_dismiss(mid: str):
    return services.dismiss_offer(mid)


@app.post("/api/merchants/{mid}/consents")
def consent(mid: str, body: ConsentIn):
    return services.record_consent(mid, body.kind, body.granted)


@app.get("/api/merchants/{mid}/consents")
def consent_status(mid: str):
    services.get_passport(mid)
    return {
        "policy_terms": services.has_consent(mid, "policy_terms"),
        "settlement_data": services.has_consent(mid, "settlement_data"),
    }


@app.post("/api/merchants/{mid}/policy", status_code=201)
def opt_in(mid: str, body: OptInIn):
    return services.opt_in(mid, body.acknowledged_total_premium_inr)


@app.get("/api/merchants/{mid}/policy")
def policy(mid: str):
    return services.active_policy(mid)


@app.delete("/api/merchants/{mid}/policy")
def cancel(mid: str):
    return services.cancel_policy(mid)


@app.get("/api/merchants/{mid}/activity")
def activity(mid: str):
    return services.activity_band(mid)


@app.get("/api/merchants/{mid}/settlements")
def settlements(mid: str):
    return services.settlement_series(mid)


@app.get("/api/samples")
def samples():
    return ai.SAMPLE_TRANSCRIPTS


@app.post("/api/merchants/{mid}/claims/transcribe")
async def transcribe(mid: str, file: UploadFile = File(...), language: str | None = Form(None)):
    text, source = ai.transcribe(await file.read(), file.filename or "audio.webm", language)
    if not text:
        raise HTTPException(503, "Speech-to-text unavailable. Please type your report or use a sample.")
    return {"transcript": text, "source": source}


@app.post("/api/merchants/{mid}/claims/draft")
def claim_draft(mid: str, body: DraftIn):
    return services.draft_claim(mid, body.transcript)


@app.post("/api/merchants/{mid}/claims", status_code=201)
def claim_submit(mid: str, body: FnolIn):
    return services.submit_claim(mid, body.model_dump())


@app.post("/api/merchants/{mid}/restart", status_code=201)
def restart(mid: str):
    return services.start_restart(mid)


@app.get("/api/merchants/{mid}/audit")
def audit_log(mid: str, limit: int = 30):
    return services.get_audit(mid, limit)


@app.get("/api/merchants/{mid}/claims")
def merchant_claims(mid: str):
    return services.list_claims(mid)


@app.get("/api/merchants/{mid}/tickets")
def merchant_tickets(mid: str):
    return services.list_tickets(mid)


@app.post("/api/demo/seed")
def demo_seed():
    return services.seed_demo_merchant()


@app.post("/api/demo/reset")
def demo_reset():
    return services.reset_demo()


@app.get("/api/pilot")
def pilot_view():
    return services.get_pilot_data()


@app.get("/api/economics")
def economics_view(
    yield_pct: float | None = None,
    daily_inr: float | None = None,
    device_cost_inr: float = 0.0,
    device_loss_rate_pct: float = 0.0,
):
    n = economics.load_numbers()
    daily = daily_inr if daily_inr is not None else n["pricing"]["daily_premium_inr"]["value"]
    y = yield_pct if yield_pct is not None else n["revenue"]["intermediary_yield_pct"]["value"]
    years = economics.model_table(n, y, daily)
    y3 = years[2]
    annual_replacements = y3.avg_policies * (max(0.0, device_loss_rate_pct) / 100.0)
    annual_logistics_cost_cr = round(annual_replacements * max(0.0, device_cost_inr) / economics.CRORE, 4)
    adjusted_y3_contribution_cr = round(y3.contribution_cr - annual_logistics_cost_cr, 2)
    return {
        "assumptions": {"daily_inr": daily, "yield_pct": y},
        "years": [r.__dict__ for r in years],
        "market": economics.market_scenarios(n),
        "breakeven_policies": economics.breakeven_policies(n["model_years"][2]["opex_cr"], daily, y),
        "device_logistics_sensitivity": {
            "device_cost_inr": device_cost_inr,
            "device_loss_rate_pct": device_loss_rate_pct,
            "year3_replacements": round(annual_replacements),
            "year3_logistics_cost_cr": annual_logistics_cost_cr,
            "adjusted_year3_contribution_cr": adjusted_y3_contribution_cr,
        },
        "verdict": "The 45-day pilot is not profitable. Scale pays only if permitted remuneration is confirmed.",
    }


@app.get("/api/rules/public")
def public_rules():
    return {"product": rules.RULES["product"], "eligibility": rules.RULES["eligibility"]}
