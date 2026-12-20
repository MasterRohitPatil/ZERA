"""HTTP layer. Thin: validate input, enforce JWT auth & roles, delegate to services."""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import ai, auth, db, economics, rules, services

MAX_AUDIO_BYTES = 10 * 1024 * 1024


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init_db()
    yield


app = FastAPI(title="Zera API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.exception_handler(services.DomainError)
async def domain_error_handler(_, exc: services.DomainError):
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=exc.status, content={"detail": str(exc)})


Band = Literal["low", "mid", "high"]
Role = Literal["merchant", "insurer", "ops"]


class DemoTokenIn(BaseModel):
    role: Role
    merchant_id: str | None = None


class LoginIn(BaseModel):
    identifier: str = Field(min_length=3, max_length=80)


class OnboardIn(BaseModel):
    shop_name: str = Field(min_length=2, max_length=80)
    owner_name: str = Field(min_length=2, max_length=80)
    language: Literal["hi", "mr", "en"] = "hi"
    shop_age_months: int = Field(ge=0, le=1200)
    stock_band: Band
    device_id: str = Field(min_length=4, max_length=40)
    phone: str = Field(default="", max_length=24)
    shop_type: str = Field(default="Kirana & General Store", max_length=80)
    gstin: str = Field(default="", max_length=20)
    pan_no: str = Field(default="", max_length=16)
    aadhaar_no: str = Field(default="", max_length=20)
    shop_established: str = Field(default="", max_length=16)


class PassportUpdateIn(BaseModel):
    stock_band: Band | None = None
    device_id: str | None = Field(default=None, min_length=4, max_length=40)


class UpiIn(BaseModel):
    upi_id: str = Field(max_length=130)


class ConsentIn(BaseModel):
    kind: Literal["policy_terms", "settlement_data"]
    granted: bool


class OptInIn(BaseModel):
    acknowledged_total_premium_inr: int


class TopUpIn(BaseModel):
    season: Literal["diwali", "monsoon"]
    acknowledged_total_premium_inr: int


class DeductionIn(BaseModel):
    settlement_inr: int = Field(ge=0, le=10_000_000)
    day_date: str | None = None


class PauseIn(BaseModel):
    paused: bool


class DraftIn(BaseModel):
    transcript: str = Field(min_length=3, max_length=2000)


class FnolIn(BaseModel):
    loss_type: str
    loss_date: str | None = None
    description: str = Field(max_length=1000)
    estimated_loss_inr: int | None = Field(default=None, ge=0)
    confidence: float = 1.0
    evidence: list[dict] = Field(default_factory=list)


class ReplyIn(BaseModel):
    message: str = Field(default="", max_length=600)
    evidence: list[dict] = Field(default_factory=list)


class InsurerDecisionIn(BaseModel):
    decision: Literal["approved", "needs_info", "declined"]
    assessed_amount_inr: int | None = Field(default=None, ge=0)
    note: str = Field(min_length=2, max_length=600)
    reason_code: str = Field(default="", max_length=60)
    requested_info: str = Field(default="", max_length=200)


class TicketStatusIn(BaseModel):
    status: Literal["requested", "dispatched", "delivered"]
    note: str = Field(default="", max_length=240)


class GrievanceResolveIn(BaseModel):
    resolution_note: str = Field(min_length=3, max_length=500)


class BackupPaymentIn(BaseModel):
    amount_inr: int = Field(gt=0, le=200_000)
    payer_label: str = Field(default="Counter Customer", max_length=60)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    language: Literal["hi", "mr", "en"] = "en"


class GrievanceIn(BaseModel):
    category: Literal["deduction", "claim", "device", "privacy", "other"] = "other"
    subject: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=5, max_length=1000)


class ErasureIn(BaseModel):
    note: str = Field(default="", max_length=200)


# ---------- public & health ----------
@app.get("/api/health")
def health():
    providers = ai.providers_status()
    return {
        "ok": True,
        "ai_mode": ai.mode(),
        "primary_provider": ai.primary_provider(),
        "live_key_present": providers["groq"] or providers["gemini"],
        "providers": providers,
        "demo_auth_enabled": auth.demo_auth_enabled(),
    }


@app.get("/api/rules/public")
def public_rules():
    return {
        "product": rules.RULES["product"],
        "eligibility": rules.RULES["eligibility"],
        "deductions": rules.RULES.get("deductions", {}),
        "seasonal_topups": rules.RULES.get("seasonal_topups", {}),
        "grievance": rules.RULES.get("grievance", {}),
    }


@app.get("/api/samples")
def samples():
    return ai.SAMPLE_TRANSCRIPTS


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


# ---------- auth & demo controls ----------
@app.post("/api/auth/demo-token")
def issue_demo_token(body: DemoTokenIn):
    if not auth.demo_auth_enabled():
        raise HTTPException(status_code=403, detail="Demo role switcher is disabled in this environment")
    auth.check_rate_limit(f"demo_token:{body.role}", limit=60, window_s=60)
    mid = body.merchant_id
    if body.role == "merchant" and not mid:
        p = services.seed_demo_merchant()
        mid = p["merchant_id"]
    token = auth.issue_token(body.role, mid)
    return {"access_token": token, "token_type": "bearer", "role": body.role, "merchant_id": mid}


@app.post("/api/auth/login")
def login(body: LoginIn):
    p = services.login_merchant(body.identifier)
    return {**p, "access_token": auth.issue_token("merchant", p["merchant_id"]), "role": "merchant"}


@app.get("/api/auth/me")
def auth_me(actor: dict = Depends(auth.get_actor)):
    return {"role": actor["role"], "merchant_id": actor.get("merchant_id")}


@app.post("/api/demo/seed")
def demo_seed():
    if not auth.demo_auth_enabled():
        raise HTTPException(status_code=403, detail="Demo endpoints are disabled in this environment")
    p = services.seed_demo_merchant()
    return {**p, "access_token": auth.issue_token("merchant", p["merchant_id"]), "role": "merchant"}


@app.post("/api/demo/reset")
def demo_reset():
    if not auth.demo_auth_enabled():
        raise HTTPException(status_code=403, detail="Demo endpoints are disabled in this environment")
    p = services.reset_demo()
    return {**p, "access_token": auth.issue_token("merchant", p["merchant_id"]), "role": "merchant"}


@app.post("/api/merchants", status_code=201)
def onboard(body: OnboardIn):
    p = services.create_merchant_with_passport(**body.model_dump())
    return {**p, "access_token": auth.issue_token("merchant", p["merchant_id"]), "role": "merchant"}


# ---------- merchant-scoped endpoints (JWT + ownership enforced) ----------
@app.get("/api/merchants/{mid}/passport")
def passport(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.get_passport(mid)


@app.get("/api/merchants/{mid}/passport/kyc")
def passport_kyc(mid: str, actor: dict = Depends(auth.get_actor)):
    if actor.get("role") != "merchant" or actor.get("merchant_id") != mid:
        raise HTTPException(status_code=403, detail="Only the merchant account owner can reveal personal KYC details")
    return services.get_passport_kyc(mid)


@app.patch("/api/merchants/{mid}/passport")
def passport_update(mid: str, body: PassportUpdateIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.update_passport(mid, body.stock_band, body.device_id)


@app.put("/api/merchants/{mid}/upi")
def set_upi(mid: str, body: UpiIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.set_merchant_upi(mid, body.upi_id)


@app.get("/api/merchants/{mid}/certificate")
def certificate(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.get_certificate(mid)


@app.get("/api/merchants/{mid}/offer")
def offer(mid: str, season: str = "auto", actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    suppression = services.offer_suppression(mid)
    nudge = None if suppression["suppressed"] else services.seasonal_nudge(season_override=season)
    return {"offer": services.get_offer(mid), "nudge": nudge, "suppression": suppression}


@app.post("/api/merchants/{mid}/offer/dismiss")
def offer_dismiss(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.dismiss_offer(mid)


@app.post("/api/merchants/{mid}/offer/reset-nudges")
def offer_reset_nudges(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.reset_offer_nudges(mid)


@app.post("/api/merchants/{mid}/consents")
def consent(mid: str, body: ConsentIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.record_consent(mid, body.kind, body.granted)


@app.get("/api/merchants/{mid}/consents")
def consent_status(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    services.get_passport(mid)
    return {
        "policy_terms": services.has_consent(mid, "policy_terms"),
        "settlement_data": services.has_consent(mid, "settlement_data"),
    }


@app.post("/api/merchants/{mid}/policy", status_code=201)
def opt_in(mid: str, body: OptInIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.opt_in(mid, body.acknowledged_total_premium_inr)


@app.get("/api/merchants/{mid}/policy")
def policy(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.active_policy(mid)


@app.delete("/api/merchants/{mid}/policy")
def cancel(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.cancel_policy(mid)


@app.post("/api/merchants/{mid}/policy/pause")
def pause_policy(mid: str, body: PauseIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.set_policy_pause(mid, body.paused)


@app.get("/api/merchants/{mid}/topups")
def get_topups(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_topups(mid)


@app.post("/api/merchants/{mid}/topups", status_code=201)
def create_topup(mid: str, body: TopUpIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.buy_topup(mid, body.season, body.acknowledged_total_premium_inr)


@app.get("/api/merchants/{mid}/ledger")
def ledger(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_ledger(mid)


@app.post("/api/merchants/{mid}/ledger/simulate", status_code=201)
def ledger_simulate(mid: str, body: DeductionIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.simulate_deduction(mid, body.settlement_inr, body.day_date)


@app.get("/api/merchants/{mid}/activity")
def activity(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.activity_band(mid)


@app.get("/api/merchants/{mid}/settlements")
def settlements(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.settlement_series(mid)


@app.post("/api/merchants/{mid}/claims/transcribe")
async def transcribe(
    mid: str,
    file: UploadFile = File(...),
    language: str | None = Form(None),
    actor: dict = Depends(auth.get_actor),
):
    auth.require_merchant_access(mid, actor)
    auth.check_rate_limit(f"transcribe:{mid}", limit=20, window_s=60)
    data = await file.read()
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "Audio file too large (max 10 MB).")
    res = ai.transcribe_multilingual(data, file.filename or "audio.webm", language)
    text = res["english_transcript"] or res["original_transcript"]
    if not text:
        raise HTTPException(503, "Speech-to-text unavailable. Please type your report or use a sample.")
    return {
        "transcript": text,
        "english_transcript": res["english_transcript"],
        "original_transcript": res["original_transcript"],
        "detected_language": res["detected_language"],
        "source": res["source"],
    }


@app.post("/api/merchants/{mid}/claims/draft")
def claim_draft(mid: str, body: DraftIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    auth.check_rate_limit(f"draft:{mid}", limit=30, window_s=60)
    return services.draft_claim(mid, body.transcript)


@app.post("/api/merchants/{mid}/claims", status_code=201)
def claim_submit(mid: str, body: FnolIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    payload = body.model_dump()
    evidence = payload.pop("evidence", [])
    return services.submit_claim(mid, payload, evidence=evidence)


@app.post("/api/merchants/{mid}/claims/{cid}/reply")
def claim_reply(mid: str, cid: str, body: ReplyIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.merchant_reply_claim(mid, cid, body.message, body.evidence)


@app.get("/api/merchants/{mid}/claims")
def merchant_claims(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_claims(mid)


@app.post("/api/merchants/{mid}/restart", status_code=201)
def restart(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.start_restart(mid)


@app.get("/api/merchants/{mid}/tickets")
def merchant_tickets(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_tickets(mid)


@app.get("/api/merchants/{mid}/restart/payments")
def backup_payments(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_backup_payments(mid)


@app.post("/api/merchants/{mid}/restart/simulate-payment", status_code=201)
def backup_payment_sim(mid: str, body: BackupPaymentIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.simulate_backup_payment(mid, body.amount_inr, body.payer_label)


@app.post("/api/merchants/{mid}/chat")
def sahayak_chat(mid: str, body: ChatIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    auth.check_rate_limit(f"chat:{mid}", limit=40, window_s=60)
    return services.chat_sahayak(mid, body.message, body.language)


@app.get("/api/merchants/{mid}/notifications")
def get_notifications(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_notifications(mid)


@app.post("/api/merchants/{mid}/notifications/read")
def read_notifications(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.mark_notifications_read(mid)


@app.get("/api/merchants/{mid}/grievances")
def get_grievances(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_grievances(mid)


@app.post("/api/merchants/{mid}/grievances", status_code=201)
def file_grievance(mid: str, body: GrievanceIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.create_grievance(mid, body.category, body.subject, body.description)


@app.post("/api/merchants/{mid}/grievances/{gid}/escalate")
def escalate_grievance(mid: str, gid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.escalate_grievance(mid, gid)


@app.get("/api/merchants/{mid}/privacy/export")
def privacy_export(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.export_privacy_data(mid)


@app.get("/api/merchants/{mid}/privacy/requests")
def privacy_requests(mid: str, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.list_privacy_requests(mid)


@app.post("/api/merchants/{mid}/privacy/erasure-request", status_code=201)
def privacy_erasure(mid: str, body: ErasureIn, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.create_erasure_request(mid, body.note)


@app.get("/api/merchants/{mid}/audit")
def audit_log(mid: str, limit: int = 30, actor: dict = Depends(auth.get_actor)):
    auth.require_merchant_access(mid, actor)
    return services.get_audit(mid, limit)


# ---------- audit verification & demo tamper ----------
@app.get("/api/audit/verify")
def verify_audit(_: dict = Depends(auth.get_actor)):
    return db.verify_audit_chain()


@app.get("/api/audit/all")
def all_audit(limit: int = 40, _: dict = Depends(auth.require_role("ops", "insurer"))):
    return services.get_audit(None, limit)


@app.post("/api/demo/tamper-audit")
def tamper_audit(_: dict = Depends(auth.require_role("ops"))):
    if not auth.demo_auth_enabled():
        raise HTTPException(403, "Demo tamper simulation is disabled in production")
    return services.tamper_audit_demo()


@app.post("/api/demo/restore-audit")
def restore_audit(_: dict = Depends(auth.require_role("ops"))):
    if not auth.demo_auth_enabled():
        raise HTTPException(403, "Demo tamper restore is disabled in production")
    return services.restore_audit_demo()


# ---------- insurer desk (insurer role only) ----------
@app.get("/api/insurer/claims")
def insurer_claims(_: dict = Depends(auth.require_role("insurer"))):
    return services.insurer_list_claims()


@app.post("/api/insurer/claims/{cid}/decide")
def insurer_decide(cid: str, body: InsurerDecisionIn, _: dict = Depends(auth.require_role("insurer"))):
    return services.insurer_decide_claim(
        cid, body.decision, body.assessed_amount_inr, body.note, body.reason_code, body.requested_info
    )


# ---------- ops portfolio, tickets & partner grievances ----------
@app.get("/api/ops/portfolio")
def ops_portfolio(_: dict = Depends(auth.require_role("ops"))):
    return services.get_ops_portfolio()


@app.get("/api/ops/tickets")
def ops_tickets(_: dict = Depends(auth.require_role("ops"))):
    return services.ops_list_tickets()


@app.post("/api/ops/tickets/{tid}/status")
def ops_ticket_status(tid: str, body: TicketStatusIn, _: dict = Depends(auth.require_role("ops"))):
    return services.ops_update_ticket_status(tid, body.status, body.note)


@app.get("/api/partner/grievances")
def partner_grievances(actor: dict = Depends(auth.require_role("ops", "insurer"))):
    return services.partner_list_grievances(actor["role"])


@app.post("/api/partner/grievances/{gid}/resolve")
def partner_resolve_grievance(gid: str, body: GrievanceResolveIn, actor: dict = Depends(auth.require_role("ops", "insurer"))):
    return services.partner_resolve_grievance(gid, body.resolution_note, actor["role"])
