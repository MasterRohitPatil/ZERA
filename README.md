<p align="center">
  <img src="docs/assets/zera-banner.svg" alt="Zera — Not just cover for the loss, but a way to restart the shop" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/MasterRohitPatil/ZERA"><img src="https://img.shields.io/badge/GitHub-MasterRohitPatil%2FZERA-071A33?style=for-the-badge&logo=github" alt="GitHub Repository" /></a>
  <img src="https://img.shields.io/badge/Zero%20API%20Key-Demo%20Mode%20Default-0F766E?style=for-the-badge" alt="Runs Without API Key" />
  <img src="https://img.shields.io/badge/Live%20AI-Gemini%20%2B%20Groq%20Fallback-00A8E8?style=for-the-badge" alt="Gemini + Groq Live Ready" />
  <img src="https://img.shields.io/badge/Guardrails-IRDAI%20%26%20DPDP-1E293B?style=for-the-badge" alt="IRDAI and DPDP Guardrails" />
  <img src="https://img.shields.io/badge/Pytest-58%20Invariants%20Passing-16A34A?style=for-the-badge" alt="Pytest Verified" />
</p>

<p align="center">
  <strong>Team AIMLess</strong> (Rohit Patil &amp; Riya Chaurasiya) · <em>Paytm Hackathon: Insurance, From Afterthought to Default</em><br />
  <a href="#-the-problem--continuity-thesis">Problem</a> ·
  <a href="#-4-act-visual-product-walkthrough">4-Act Walkthrough</a> ·
  <a href="#-what-makes-the-zera-website--engineering-stand-out">Website Positives</a> ·
  <a href="#-market-sizing-unit-economics--break-even-act-4">Unit Economics</a> ·
  <a href="#-architecture-sequence-flow--ai-safety-firewall">Architecture &amp; Mermaid</a> ·
  <a href="#-claim--code--automated-test-evidence-matrix">Evidence Matrix</a> ·
  <a href="#-45-day-randomized-pilot--kill-metrics">45-Day Pilot</a> ·
  <a href="#-quickstart-zero-api-key-required">Quickstart</a>
</p>

---

### 4-Screen Visual Index (Multi-Page App Preview)

| [Act 1 · Explicit Cover & DPDP Consent](#act-1--explicit-daily-cover--real-time-dpdp-consent-merchantcover) | [Act 2 · Multilingual Voice FNOL Studio](#act-2--vernacular-voice-to-fnol-studio--dukaan-passport-merchantclaims) | [Act 3 · Counter Backup UPI QR Standee](#act-3--day-0-counter-backup-upi-qr--hardware-dispatch-merchantrestart) | [Act 4 · Unit Economics & Break-Even](#act-4--live-unit-economics--break-even-console-consoleeconomics) |
| :---: | :---: | :---: | :---: |
| [<img src="docs/screenshots/01-cover-and-dpdp-consent.png" alt="Cover and DPDP Consent preview" width="220" />](#act-1--explicit-daily-cover--real-time-dpdp-consent-merchantcover) | [<img src="docs/screenshots/02-voice-claim-fnol-studio.png" alt="Voice Claim Studio preview" width="220" />](#act-2--vernacular-voice-to-fnol-studio--dukaan-passport-merchantclaims) | [<img src="docs/screenshots/03-shop-restart-backup-qr.png" alt="Shop Restart QR preview" width="220" />](#act-3--day-0-counter-backup-upi-qr--hardware-dispatch-merchantrestart) | [<img src="docs/screenshots/04-economics-and-pilot-console.png" alt="Economics Console preview" width="220" />](#act-4--live-unit-economics--break-even-console-consoleeconomics) |

---

## ⚡ The Problem & Continuity Thesis

Kirana and small retail merchants on Paytm QR/Soundbox earn in small daily cashflows (`₹1,000–₹8,000/day`), yet commercial business cover is sold as one large annual cheque (`₹7,300+`). When fire, theft, monsoon stock damage, or Soundbox theft strikes, two things break simultaneously: **inventory is lost AND the counter stops accepting digital UPI payments on the exact day the merchant needs liquidity most.**

**Zera** solves both halves of the disruption in one continuous merchant rail:
1. **Before loss:** Transparent opt-in settlement-linked cover (`₹10–₹30/day` equivalent, with full 365-day total disclosed up front) paired with a dated, versioned **Dukaan Restart Passport**.
2. **After loss:** The merchant speaks in **Hindi, Marathi, or English**; assistive AI structures the transcript into a First Notice of Loss (**FNOL**) pre-filled from the Passport and submits it to the mock insurer (`ACK-...`).
3. **Same-day shop restart:** On Soundbox theft or damage, Zera immediately shows a scannable **Backup UPI QR** so counter collections continue the same day while tracking a **2–5 working day** replacement Soundbox dispatch (subject to Paytm service capacity).

<p align="center">
  <img src="docs/assets/zera-disruption-gap.svg" alt="Without Zera vs With Zera merchant continuity comparison" width="100%" />
</p>

---

## 🎬 4-Act Visual Product Walkthrough

### Act 1 · Explicit Daily Cover & Real-Time DPDP Consent (`/merchant/cover`)

<p align="center">
  <img src="docs/screenshots/01-cover-and-dpdp-consent.png" alt="Zera Cover Offer and DPDP Consent Page" width="100%" />
</p>

| Design Choice | What Judges & Merchants See | Verified Behaviour |
| :--- | :--- | :--- |
| **3-Tier Insurer-Fixed Plans** | `Low ₹10/d (₹3,650)` · `Mid ₹20/d (₹7,300)` · `High ₹30/d (₹10,950)` | Daily equivalent, full 365-day total, and sum insured (`₹50k / ₹1.5L / ₹4L`) carry equal visual weight—never hidden behind "₹20/day" framing alone. |
| **Separate Unticked Consents** | Box 1: Policy Terms (required) · Box 2: DPDP Settlement Data (optional) | Both start unticked. Ticking Box 2 unlocks the consented activity band (`MID · ₹3,455/day`) and 30-day QR chart; 1-tap withdrawal re-locks data immediately. |
| **Respectful Nudge Hygiene** | Seasonal prompt with `Ignore / Not now (0/2)` | Ignoring twice automatically suppresses proactive nudges while keeping voluntary opt-in open. |

---

### Act 2 · Vernacular Voice-to-FNOL Studio & Dukaan Passport (`/merchant/claims`)

<p align="center">
  <img src="docs/screenshots/02-voice-claim-fnol-studio.png" alt="Zera AI Voice Claim Studio and FNOL Prefill" width="100%" />
</p>

| Design Choice | What Judges & Merchants See | Verified Behaviour |
| :--- | :--- | :--- |
| **Voice + Multilingual Samples** | Live `Record Voice` (`MediaRecorder` → Groq Whisper) + HI / MR / EN chips | Works out of the box with 4 realistic loss scenarios or real browser audio; transcript stays editable before extraction. |
| **Passport Pre-Fill + AI Guardrail** | Locked shop/device facts alongside `extractor: groq_llm` (`95%` confidence) | Dukaan Passport `v1` auto-fills `Sharma Kirana & General Store`, `SB-NSK-40821`, and `₹1,50,000` sum insured; reports below `0.75` confidence flag human review. |
| **Insurer Acknowledgement Only** | Official receipt `ACK-9D8273FF` + 3-stage tracker + FNOL history table | Explicitly states the **insurer alone reviews and decides claims**—zero promise of instant payout. |

---

### Act 3 · Day-0 Counter Backup UPI QR & Hardware Dispatch (`/merchant/restart`)

<p align="center">
  <img src="docs/screenshots/03-shop-restart-backup-qr.png" alt="Zera Shop Restart Backup UPI QR Standee and Soundbox Replacement Ticket" width="100%" />
</p>

| Design Choice | What Judges & Merchants See | Verified Behaviour |
| :--- | :--- | :--- |
| **Scannable Counter UPI Standee** | Vector `QRCodeSVG` + `zera.demo.mer_demo_sharma@paytm` + Full-Screen modal | Triggered automatically when filing a `device_theft` / `device_damage` claim (or standalone emergency request) so counter collections keep running on Day 0. |
| **Honest Logistics Tracker** | Ticket `tkt_010f560832` across 3 transparent fulfillment stages | Shows `2–5 working days` ETA alongside the explicit caveat: *"Timing depends on Paytm service capacity in your area."* |

---

## ✨ What Makes the Zera Website & Engineering Stand Out

### 8 Positives of the Zera Multi-Page Web & Mobile App

1. **Public Landing → Login → Strict Role-Guarded Workspace (`react-router-dom`):** Clean separation between the public `apps/web/src/pages/LandingPage.tsx` (with isolated `#demo-accounts` sandbox cards), `apps/web/src/pages/LoginPage.tsx` (Phone/Merchant ID sign-in, new shop registration & partner portals), and a strict `RequireAuth` route guard in `apps/web/src/App.tsx` that redirects unauthenticated or wrong-role URL edits back safely.
2. **Collapsible Linear `1 → 6` Jury-Flow Sidebar & Calm Editorial UI:** `apps/web/src/components/AppShell.tsx` orders Merchant navigation linearly (*Dashboard → Dukaan Passport → Cover & Consent → Deduction Ledger → Voice Claim → Restart & Backup QR*) with **Certificate & Help** collapsed neatly below, always-visible **Audit Trail & Rules** for Insurer/Ops, color-coded role pills, and warm ivory + forest green styling (`DM Sans` + `IBM Plex Mono` + `Noto Sans Devanagari` — zero neon gradients).
3. **Zero-API-Key Instant Evaluation (`ZERA_AI_MODE=demo`) + Live Gemini → Groq Chain (`ZERA_AI_MODE=live`):** Evaluators can click through every route immediately with deterministic Hindi/Marathi/English rules, or enable live **Gemini (`gemini-3.5-flash-lite`) primary → Groq (`openai/gpt-oss-120b` + `whisper-large-v3-turbo`) fallback** extraction and chat.
4. **1-Click Judge Controls & Real Phone/UPI Sign-In:** Sandbox cards seed `Sharma Kirana & General Store` (`mer_demo_sharma`) backed by 30 days of synthetic QR settlements in `data/settlements.csv` and reset SQLite cleanly in one click — while `POST /api/auth/login` lets any merchant sign in with their phone number or Merchant ID.
5. **Live DPDP Privacy Shield & Guided Voice Claim Helper:** The 30-day SVG Daily QR Settlement bar chart stays locked behind a privacy shield until optional `settlement_data` consent is granted (and re-locks upon withdrawal). On Voice Claim, an EN/HI/MR helper box tells shopkeepers the 4 exact facts to say.
6. **Trilingual Bharat-Ready UX (`EN / हिं / मर`):** Top-bar toggle switches interface copy cleanly across English, Hindi, and Marathi with Devanagari font support.
7. **Counter-Ready Full-Screen UPI Standee & Phone-as-Soundbox:** One click opens a high-contrast counter QR standee (no preset amount, works with personal or business UPI IDs) plus simulated Hindi spoken payment alerts.
8. **Self-Verifying Code-to-README Parity:** Automated `pytest` checks inspect `README.md`, validate every SVG as well-formed XML, verify every cited file path and test function exists, and verify core financial numbers match `numbers.yaml`.

### Multi-Page Route Directory (`apps/web/src/pages/`) — Zera v2

| Route | Page Module | Core Experience |
| :--- | :--- | :--- |
| `/` | `apps/web/src/pages/LandingPage.tsx` | Calm public landing page, 4-stage story & isolated `#demo-accounts` sandbox section |
| `/login` | `apps/web/src/pages/LoginPage.tsx` | Sign in by phone number or Merchant ID, register new shop, or open Partner portals |
| `/app` | `apps/web/src/pages/MerchantHomePage.tsx` | Merchant Dashboard with consent-gated 30-day SVG QR settlement bar chart |
| `/app/passport` | `apps/web/src/pages/PassportPage.tsx` | SHA-256 sealed Dukaan Restart Passport credential & stock-band updater |
| `/app/certificate` | `apps/web/src/pages/CertificatePage.tsx` | Printable Passport & policy certificate (`Print / Save as PDF`) |
| `/app/cover` | `apps/web/src/pages/CoverConsentPage.tsx` | 3-tier upfront pricing, Diwali/Monsoon top-ups, unticked consents & 2-strike suppression |
| `/app/ledger` | `apps/web/src/pages/LedgerPage.tsx` | Honest daily settlement deduction ledger (`₹0`-day skip, pause, 7d grace, 14d lapse) |
| `/app/claims` | `apps/web/src/pages/VoiceClaimPage.tsx` | Guided voice input box, HI-MR-EN mic/transcript → Passport prefill → Insurer `ACK-` timeline |
| `/app/restart` | `apps/web/src/pages/RestartPage.tsx` | Custom personal/business UPI QR standee & Phone-as-Soundbox Hindi voice alerts |
| `/insurer` | `apps/web/src/pages/InsurerDeskPage.tsx` | Role-guarded licensed insurer portal (Approve / Request Info / Decline) |
| `/console/portfolio` | `apps/web/src/pages/OpsPortfolioPage.tsx` | Role-guarded Paytm Ops portfolio (`₹0` claims float held by Paytm) |
| `/console/economics` | `apps/web/src/pages/EconomicsPage.tsx` | Custom SVG 3-Year financial chart, sensitivity sliders & `54,795` break-even calculator |
| `/console/pilot` | `apps/web/src/pages/PilotPage.tsx` | Synthetic 45-day A/B pilot kill-metric dashboard (`≥15%` opt-in, `≥70%` Day-60 active) |
| `/console/governance` | `apps/web/src/pages/GovernancePage.tsx` | AI firewall summary, SHA-256 hash-chained audit verifier & demo tamper test |
| `/help/grievance` | `apps/web/src/pages/GrievancePage.tsx` | In-app complaints, 3-step ladder & official IRDAI Bima Bharosa / Ombudsman portals |
| `/help/privacy` | `apps/web/src/pages/PrivacyRightsPage.tsx` | DPDP portable JSON export, consent toggle & statutory-notice erasure requests |

> Legacy `/merchant/*` URLs automatically redirect to their matching `/app/*` routes.

### What's New in Zera v2 (Jury-Ready Upgrade)

* **Signed JWT Auth, Persistent Session & Strict Guards (`apps/api/zera/auth.py`):** HMAC-SHA256 bearer tokens (with persistent local `.jwt_secret` across restarts) enforce `merchant`, `insurer`, and `ops` boundaries (`401` unauthenticated, `403` cross-merchant or unauthorized role access), paired with `POST /api/auth/login` (phone or Merchant ID), `RequireAuth` redirects in `apps/web/src/App.tsx`, and a 1-click sandbox switcher (disableable via `ZERA_DEMO_AUTH=false`).
* **Gemini Primary + Groq Fallback AI Chain (`apps/api/zera/ai.py`):** Extraction & **Zera Sahayak** chat run **Gemini (`gemini-3.5-flash-lite`) → `gemini-3-flash-preview` → Groq (`openai/gpt-oss-120b` / `20b`) → deterministic `demo_rules` fallback**; audio STT runs Groq Whisper → Gemini audio.
* **Linear `1 → 6` Calm Editorial Redesign (`apps/web/src/components/AppShell.tsx`):** Warm ivory (`#FAF9F6`) + forest green (`#1B4332`) palette with `DM Sans` + `IBM Plex Mono`, collapsible numbered sidebar for stage walkthroughs, color-coded role pills, and guided voice input helper box.
* **Zera Sahayak Guardrailed Chat (`apps/web/src/components/SahayakDrawer.tsx`):** Blocks discount/approval prompt injections in English, Hindi & Marathi before calling any LLM and scrubs banned words from outputs.
* **Tamper-Evident SHA-256 Hash-Chained Audit (`apps/api/zera/db.py`):** Every audit record chains `prev_hash → row_hash` with a live **Verify Audit Chain** button (and Ops-only demo tamper test). *Called tamper-evident, not blockchain.*
* **Custom UPI QR & Phone-as-Soundbox (`apps/web/src/pages/RestartPage.tsx`):** Merchants enter their own personal or business UPI ID (saved only in local git-ignored SQLite, no preset amount) plus simulated Hindi spoken payment confirmations.
* **5-Minute Stage Playbook:** See `docs/JURY_DEMO_SCRIPT.md` for click-by-click flow, 10 hard jury Q&As, and offline fallback instructions.

### 5 Structural Business Positives (Why Only Paytm Wins Here)

1. **Zero-CAC Merchant Touchpoint:** **5.2 crore** registered merchants and **1.64 crore** subscription merchants (`Paytm Q2 FY27 release, 30 Sep 2026`) inside India's **7.61 crore** Udyam-registered MSMEs (`99.3%` micro, `43%` trading).
2. **Consented Daily Settlement Signal:** Separate DPDP consent turns daily QR history into a rough `low / mid / high` nudge band without leaking raw ledger records or altering insurer pricing.
3. **Exclusive Hardware + QR Restart Rail:** Standalone Insurtechs can only reimburse money later; **Paytm controls both the Soundbox fleet and UPI QR identity** that restore counter collections on Day 0.
4. **Capital-Light Intermediary Model:** Distributes via an IRDAI-authorised corporate agent or broker tie-up (to be confirmed by counsel); a licensed insurer underwrites, sets pricing, and holds claims float.
5. **Assistive-Only AI Safety:** AI cannot read `rules/insurer_rules.yaml`, cannot inject pricing or claim decisions, and falls back deterministically (`demo_rules`) when offline.

---

## 📊 Market Sizing, Unit Economics & Break-Even (Act 4)

<p align="center">
  <img src="docs/assets/zera-market-funnel.svg" alt="Zera market funnel and 3-year operating contribution" width="100%" />
</p>

### Act 4 · Live Unit Economics & Break-Even Console (`/console/economics`)

<p align="center">
  <img src="docs/screenshots/04-economics-and-pilot-console.png" alt="Zera Unit Economics and Break-Even Console" width="100%" />
</p>

All figures come from `numbers.yaml` (tagged `sourced` vs `assumption`) and are unit-tested in `apps/api/tests/test_economics.py`:

* **Annualised Premium Formula:** `₹20/day` (midpoint assumption of `₹10–30/day` across Low/Mid/High stock bands) `× 365 days = ₹7,300/year` per policy.
* **Beachhead Capture Hypotheses (Annualised, Not Cumulative):**
  * **12-Month (`2%` of `1.64 crore`):** `~3.28 lakh` (`~3.3 lakh`) policies → `~₹239.44 crore` (`~₹239 crore`) insurer GWP → `~₹23.94 crore` (`~₹24 crore`) Paytm intermediary revenue at `10%` assumed yield.
  * **24-Month (`5%` of `1.64 crore`):** `~8.20 lakh` policies → `~₹598.60 crore` (`~₹599 crore`) insurer GWP → `~₹59.86 crore` (`~₹60 crore`) Paytm intermediary revenue at `10%` assumed yield.

### 3-Year Operating Model (INR Crore)

| Metric (INR Crore) | Year 1 (`10%` yield) | Year 2 (`10%` yield) | Year 3 (`10%` yield) | Year 3 Stress (`5%` yield) |
| :--- | :---: | :---: | :---: | :---: |
| **Average active policies** | 500 | 25,000 | 1,00,000 | 1,00,000 |
| **Gross written premium (insurer's, not Paytm's)** | 0.37 | 18.25 | 73.00 | 73.00 |
| **Paytm-side intermediary revenue** | 0.04 | 1.83 | 7.30 | 3.65 |
| **Operating cost (planning estimate)** | 0.90 | 2.50 | 4.00 | 4.00 |
| **Operating contribution before tax** | **(0.86)** | **(0.68)** | **3.30** | **(0.35)** |

### Break-Even & Explicit Reconciliations

* **Break-Even Scale (`₹4.00 Cr` Opex ÷ Annual Revenue/Policy):** **~54,800** (`54,795` exact) average active policies at **10% yield** (`₹730/policy/yr`), **~1,09,600** (`~1.10 lakh`) at **5% yield**, and **~36,500** at **15% yield**.
* **Year-2 Rounding Note:** Exact Year-2 revenue is `₹1.825 Cr` (`1.83` displayed), so `1.825 − 2.50 = -0.675 Cr`, rounding to `(0.68)` on magnitude.
* **Pilot vs Year-1 Reconciliation:** The 45-day pilot invites `5,000–10,000` merchants (`≥15%` target = `750–1,500` initial opt-ins), whereas Year-1 `500` **average active policies** reflects partial-year ramp and attrition over 12 months.
* **Device-Replacement Logistics Sensitivity:** Replacement logistics is not in base Opex; `/api/economics` models `device_cost_inr` and `device_loss_rate_pct` directly (e.g., `5%` annual replacement across `1,00,000` Year-3 policies at `₹1,200/device` adds `₹0.60 Cr` logistics cost, adjusting Year-3 contribution from `₹3.30 Cr` to `₹2.70 Cr`).

---

## 🛡 Architecture, Sequence Flow & AI Safety Firewall

<p align="center">
  <img src="docs/assets/zera-ai-firewall.svg" alt="Zera AI Schema Firewall and Insurer Rules Boundary" width="100%" />
</p>

### 1. System Architecture

```mermaid
flowchart TB
  M["Merchant & Partner Browser App (React 18 + React Router)"] -->|/api REST| API["FastAPI Router (main.py)"]
  API --> SVC["Domain Services & Consent Gate (services.py)"]
  SVC --> RUL["Insurer Rules Engine (rules.py + insurer_rules.yaml)"]
  SVC --> DB["SQLite Ledger (Merchants, Passports, Consents, Policies, Audit)"]
  SVC --> AI["Voice-to-FNOL Pipeline (ai.py)"]
  AI -->|ZERA_AI_MODE=live| LLM["Gemini Primary + Groq Whisper/GPT-OSS Fallback"]
  AI -->|ZERA_AI_MODE=demo| DEMO["Deterministic Keyless Rules Fallback"]
  SVC --> RST["Shop Restart Service (Backup UPI QR + Replacement Ticket)"]
  API --> ECO["Economics & Pilot Simulator (economics.py + numbers.yaml)"]
```

### 2. End-to-End Voice Claim & Shop Restart Flow

```mermaid
sequenceDiagram
  autonumber
  actor Merchant
  participant UI as Voice Claim Studio
  participant API as FastAPI Services
  participant AI as Groq / Demo Extractor
  participant Rules as Insurer Rules & Firewall
  participant Insurer as Mock Licensed Insurer

  Merchant->>UI: Speaks HI/MR/EN loss report (or picks sample)
  UI->>API: POST /claims/transcribe + /claims/draft
  API->>AI: extract_fnol(transcript)
  AI-->>API: Raw JSON candidate
  API->>Rules: sanitize_fnol() strips out-of-schema keys
  API-->>UI: Locked Passport v1 prefill + Editable FNOL + confidence
  Merchant->>UI: Reviews & confirms exact claim details
  UI->>API: POST /claims
  API->>Insurer: Submit validated FNOL
  Insurer-->>API: ACK-XXXXXXXX (insurer decides outcome later)
  alt device_theft or device_damage
    API->>API: start_restart() generates Backup UPI QR + Ticket
  end
  API-->>UI: ACK receipt + Day-0 Counter QR + 2-5d Replacement ETA
```

### 3. Consent, 2-Strike Suppression & Policy Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Onboarded: Dukaan Passport v1 minted
  Onboarded --> PromptShown: Seasonal check-in
  PromptShown --> PromptSuppressed: Ignored 2 times (2-strike rule)
  Onboarded --> Consented: Policy Terms + Exact ₹7,300 confirmed
  PromptSuppressed --> Consented: Voluntary self opt-in stays open
  Consented --> PolicyActive: Cover activated (Insurer rules)
  PolicyActive --> PolicyCancelled: 1-Tap Cancel anytime
  PolicyActive --> ClaimFiled: Voice FNOL acknowledged (ACK-)
  ClaimFiled --> RestartActive: Backup UPI QR + Soundbox ticket
```

---

## ✅ Claim → Code → Automated Test Evidence Matrix

| Pitch Promise | Implementing Code | Enforcing Automated Test(s) |
| :--- | :--- | :--- |
| **No silent deduction** (consent + exact total premium required) | `apps/api/zera/services.py` (`opt_in`, `has_consent`) | `apps/api/tests/test_consent_and_pricing.py` (`test_cannot_opt_in_without_consent`, `test_cannot_opt_in_with_wrong_premium_acknowledgement`, `test_opt_in_happy_path_and_total_disclosed`) |
| **Separate DPDP settlement consent** (1-tap withdrawal takes effect immediately) | `apps/api/zera/services.py` (`record_consent`, `activity_band`, `settlement_series`) | `apps/api/tests/test_consent_and_pricing.py` (`test_withdrawn_consent_blocks_new_policy`, `test_consents_status_endpoint_reflects_grant_and_withdrawal`), `apps/api/tests/test_claims_and_restart.py` (`test_activity_band_needs_data_consent`, `test_seeded_demo_merchant_csv_activity_and_audit`, `test_settlement_series_is_gated_by_dpdp_consent`) |
| **1-tap voluntary cancellation** | `apps/api/zera/services.py` (`cancel_policy`) | `apps/api/tests/test_consent_and_pricing.py` (`test_cancel_is_one_call`) |
| **Versioned Dukaan Restart Passport** pre-fills FNOL | `apps/api/zera/services.py` (`create_merchant_with_passport`, `update_passport`, `draft_claim`) | `apps/api/tests/test_consent_and_pricing.py` (`test_passport_is_versioned`), `apps/api/tests/test_claims_and_restart.py` (`test_draft_is_prefilled_from_passport`) |
| **AI never sets prices, eligibility, or claim outcomes** | `apps/api/zera/ai.py` (`sanitize_fnol`, `ALLOWED_FIELDS`) & `apps/api/zera/rules.py` | `apps/api/tests/test_consent_and_pricing.py` (`test_ai_cannot_inject_price_or_decision_fields`, `test_ai_module_does_not_import_pricing`) |
| **Hindi / Marathi / English voice report → structured FNOL** + review flag | `apps/api/zera/ai.py` (`transcribe`, `extract_fnol`, `demo_extract`) | `apps/api/tests/test_claims_and_restart.py` (`test_demo_extractor_hindi_fire`, `test_demo_extractor_device_theft_english`, `test_demo_extractor_marathi_stock_damage`, `test_vague_report_is_flagged_for_review`) |
| **No "instant payout", "guaranteed", or "free" claims** | `rules/insurer_rules.yaml` & `apps/api/zera/rules.py` (`contains_banned_language`) | `apps/api/tests/test_consent_and_pricing.py` (`test_offer_language_never_uses_banned_words`), `apps/api/tests/test_claims_and_restart.py` (`test_submit_returns_ack_and_never_a_payout`) |
| **2-strike offer suppression** when merchant ignores prompts | `apps/api/zera/services.py` (`dismiss_offer`, `offer_suppression`) | `apps/api/tests/test_consent_and_pricing.py` (`test_two_strike_offer_suppression`) |
| **Backup UPI QR + replacement ticket** on device loss | `apps/api/zera/services.py` (`start_restart`) & `apps/web/src/pages/RestartPage.tsx` | `apps/api/tests/test_claims_and_restart.py` (`test_device_theft_triggers_backup_qr_and_ticket`) |
| **Unit economics & README parity** verified automatically | `numbers.yaml`, `apps/api/zera/economics.py` & `apps/api/tests/test_readme_integrity.py` | `apps/api/tests/test_economics.py` (`test_annual_premium_is_7300`, `test_model_table_matches_pitch`, `test_breakeven`, `test_market_scenarios`), `apps/api/tests/test_readme_integrity.py` |
| **JWT auth, role guards & tamper-evident hash chain** | `apps/api/zera/auth.py` & `apps/api/zera/db.py` (`verify_audit_chain`) | `apps/api/tests/test_auth_and_security.py` (`test_merchant_a_cannot_access_merchant_b`, `test_merchant_cannot_call_insurer_or_ops_routes`, `test_hash_chained_audit_verifies_and_detects_tamper`) |
| **Daily deduction ledger, seasonal top-ups & `₹0` float** | `apps/api/zera/services.py` (`simulate_deduction`, `buy_topup`, `get_ops_portfolio`) | `apps/api/tests/test_v2_features.py` (`test_deduction_ledger_normal_low_pause_grace_and_lapse`, `test_seasonal_topup_requires_consent_and_exact_total`, `test_ops_portfolio_shows_zero_claims_float`) |
| **Insurer Desk, Sahayak guardrails, Grievance & DPDP rights** | `apps/api/zera/services.py` & `apps/api/zera/ai.py` (`sahayak_chat`) | `apps/api/tests/test_v2_features.py` (`test_insurer_desk_decision_and_merchant_reply_flow`, `test_sahayak_guardrail_blocks_discount_and_approval_injections`, `test_grievance_escalation_and_official_portals`, `test_dpdp_export_erasure_and_certificate`) |

---

## 🧪 45-Day Randomized Pilot & Kill Metrics

> **Badge:** `SYNTHETIC COHORT SIMULATION` (`data/pilot_cohort_synthetic.json`) — `8,000` invited tier-2 merchants across **Nashik, Indore, and Nagpur** randomised `1:1` to test whether our X-factor beats basic cover on real behavioural outcomes.

| Metric | Control: Basic Daily Cover (`n=4,000`) | Treatment: Restart Passport + Backup QR (`n=4,000`) | Kill / X-Factor Rule |
| :--- | :---: | :---: | :--- |
| **Opt-In Rate** | `15.3%` | **`17.4%`** | **Kill Gate:** `≥15%` invited opt-in |
| **Day-60 Active Retention** | `66.5%` (Misses Gate) | **`74.2%`** (Passes Gate) | **Kill Gate:** `≥70%` active at Day 60 |
| **Median FNOL Completion** | `290 sec` | **`78 sec`** (`3.7×` faster) | **X-Factor Test:** Must beat Control |
| **Median QR Reactivation** | `36 hrs` (`2,160 min`) | **`4 min`** | **X-Factor Test:** Must beat Control |
| **Language Equity (`HI / MR / EN`)** | Text form only | Voice completion `91.2%` HI / `87.6%` MR / `93.5%` EN | Guardrail tracked by language |

---

## 🚀 Quickstart (Zero API Key Required)

Zera runs completely out of the box using `ZERA_AI_MODE=demo` (deterministic extraction + synthetic settlements).

### 1. Clone the Repository
```bash
git clone https://github.com/MasterRohitPatil/ZERA.git
cd ZERA
```

### 2. Run Locally (Windows PowerShell)

**Terminal 1 — FastAPI Backend:**
```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn zera.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — React Multi-Page Web App:**
```powershell
cd apps\web
npm install
npm run dev
```
Open **`http://localhost:5173`** and click **Launch Sharma Kirana Demo** (or **Load Demo Kirana** in the sidebar).

<details>
<summary><strong>macOS / Linux Commands &amp; Optional Live Gemini / Groq Key Setup</strong></summary>

```bash
# Terminal 1 (API)
cd apps/api && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn zera.main:app --host 127.0.0.1 --port 8000

# Terminal 2 (Web)
cd apps/web && npm install && npm run dev
```

To enable live Hindi/Marathi/English speech-to-text, FNOL extraction & Zera Sahayak chat:
1. Copy `.env.example` to `apps/api/.env` (git-ignored).
2. Set `ZERA_AI_MODE=live` and add `GEMINI_API_KEY=...` (primary, `gemini-3.5-flash-lite`) and/or `GROQ_API_KEY=...` (fallback + Whisper STT).
3. Restart `uvicorn`; the header pill shows `Gemini AI` (or `Groq AI` / `Demo Rules`).

</details>

### 3. Verify Automated Test & Build Suites
```powershell
# Backend unit, invariant, economics & README integrity tests
cd apps\api
.\.venv\Scripts\python -m pytest -q

# Frontend TypeScript check & Vite production bundle
cd ..\web
npm run build
```

---

## 📁 Repository Structure

```text
ZERA/
├── README.md                              # Flagship documentation & evidence matrix
├── numbers.yaml                           # Single source of truth for all sourced & assumed figures
├── .env.example                           # Safe environment template (demo mode works keyless)
├── rules/insurer_rules.yaml               # Mock insurer-approved prices, eligibility & disclosures
├── data/
│   ├── settlements.csv                    # 30-day synthetic merchant QR settlements
│   └── pilot_cohort_synthetic.json        # Synthetic 45-day A/B pilot simulation
├── docs/
│   ├── assets/                            # 4 bespoke vector infographics (banner, gap, funnel, firewall)
│   └── screenshots/                       # 4 browser-framed product screenshots
└── apps/
    ├── api/                               # FastAPI, SQLite ledger, rules engine, AI pipeline & Pytest
    └── web/                               # React 18 + React Router + TypeScript + Tailwind multi-page app
```

---

## ⚖️ Honest Limitations ("What This Prototype Is — and Is Not")

| Area | What Is Real in This Repo | What Is Mocked / Open for Production |
| :--- | :--- | :--- |
| **Insurer & Claims** | Strict FNOL schema validation, Passport pre-fill, banned-words checks, audit log | Licensed general insurer underwriting, policy issuance, and `ACK-...` claim adjudication |
| **Payments & Logistics** | Exact total disclosure, consent gating, scannable UPI QR standee, replacement ticket state | Live UPI settlement mandates, real merchant settlement feeds, and physical Soundbox courier APIs |
| **AI & Speech** | Real Gemini (`gemini-3.5-flash-lite`) primary + Groq Whisper/GPT-OSS fallback (`live` mode) + deterministic HI/MR/EN rules (`demo` mode) | Never sets premiums, never determines eligibility, and never approves/denies claims |
| **Economics & Pilot** | Unit-tested model proving Year-1 (`(0.86) Cr`) and the 45-day pilot are **not profitable** | Confirms IRDAI corporate agent/broker route with counsel and selects fastest insurer partner |

---

## 👥 Team AIMLess

* **Rohit Patil** &amp; **Riya Chaurasiya**
* Repository: [github.com/MasterRohitPatil/ZERA](https://github.com/MasterRohitPatil/ZERA)
