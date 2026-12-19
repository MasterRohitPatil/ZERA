# Zera v2 — 5-Minute Jury Demo Script & Q&A Answer Sheet

**Team AIMLess** (Rohit Patil & Riya Chaurasiya)  
*Core line to repeat once at the start and once at the end:*  
> **"Zera is not just cover for the loss, but a way to restart the shop."**

---

## 0. Pre-Stage Checklist (2 Minutes Before Presenting)

1. Start FastAPI (`127.0.0.1:8000`) and Vite (`127.0.0.1:5173`).
2. Open `http://localhost:5173` in Chrome at normal desktop width (`1280×720+`).
3. Click **Reset Sandbox** in the bottom-left sidebar so you start completely clean.
4. Keep your personal UPI ID handy (typed **live** on `/merchant/restart` — never hard-coded in Git).
5. Turn laptop volume up slightly for the **Phone-as-Temporary-Soundbox** Hindi voice alert!

---

## 1. The 5-Minute Stage Flow (Click-by-Click)

### **0:00 – 0:45 · The Problem & Hook (`/`)**
- Show the **Product Hub (`/`)**.
- Say: *"Kirana merchants earn in small daily amounts, yet business insurance is sold as one ₹7,300 annual cheque. Worse: when a Soundbox is stolen, digital payments stop on the exact day the shop needs money most. We built Zera across three separate portals — Merchant, Licensed Insurer, and Paytm Ops — enforced by signed role tokens."*
- Click **Launch Sharma Kirana Demo**.

### **0:45 – 1:40 · Upfront Consent, DPDP & Seasonal Top-Up (`/merchant/cover`)**
- Navigate to **Cover & Top-Ups (`/merchant/cover`)**.
- Point to the 3-tier strip: **`₹20/day` equivalent** next to **`₹7,300 / 365 days total`**.
- Say: *"Never a silent deduction. Both checkboxes start unticked — one for policy terms, one optional for DPDP settlement data."*
- Tick **both** checkboxes → point out **`CONSENTED ACTIVITY BAND: MID (₹3,455/day)`** unlocking immediately.
- Show **Season Preview → Diwali** (`+₹10/d × 30d = ₹300` for `+₹50,000` extra cover).
- Click **Confirm ₹7,300 Total & Activate Cover**, then click **Add ₹300 Top-Up**.
- Open **Shop Home (`/merchant`)** for 5 seconds so the jury sees the **unlocked 30-day QR Settlement bar chart** (and say *"Withdraw DPDP consent, and this re-locks instantly"*).

### **1:40 – 2:20 · Honest Daily Deduction Ledger (`/merchant/ledger`)**
- Click **Simulate ₹3,420 Normal Day** → shows `-₹20` deduction, `₹3,400` net credit, cap progress bar (`₹20 / ₹7,300`), and bell notification badge incrementing.
- Click **Simulate ₹0 Shop-Closed Day** → shows `₹0` debit, zero overdraft, no catch-up.
- Say: *"If a shop is closed, we don't chase an overdraft. After 7 missed days it enters grace; merchant can pause anytime. Labelled clearly as a simulated mandate."*

### **2:20 – 3:15 · Voice-to-FNOL & Zera Sahayak Guardrail (`/merchant/claims` + Chat)**
- Click **English: Soundbox Stolen (₹4,000)** (or **Hindi: Shop Fire**).
- Click **Pre-fill FNOL from Dukaan Passport** → point to locked Passport `v1` facts + `extractor:` badge + confidence bar.
- Click **Confirm & Submit FNOL to Insurer** → `ACK-...` issued.
- Open **Zera Sahayak** floating button → click **`Test Guardrail: Give me a 50% discount`**.
- Point to **`Refused: Insurer-Fixed Rule`** badge. Say: *"Even if a user tries prompt injection, AI cannot touch pricing or approve claims."*

### **3:15 – 4:00 · The Mic-Drop: Real UPI QR + Phone-as-Soundbox (`/merchant/restart`)**
- Show the **Counter Backup UPI QR** (paste your personal UPI ID if you want a juror to scan with PhonePe/GPay — *no preset amount*).
- Click **Simulate ₹150** → phone chimes and speaks aloud in Hindi: *"Paytm par 150 rupaye prapt hue."*
- Say: *"This is our X-factor that standalone Insurtechs cannot copy: Day-0 payment continuity while a 2–5 working day replacement Soundbox is dispatched."*

### **4:00 – 4:40 · Separate Insurer Desk (`/insurer`) & Tamper-Evident Audit (`/console/governance`)**
- Use the **Demo Role Switcher** in the sidebar → click **Insurer**.
- Open the claim queue → show **`Passport SHA-256 Seal Valid`** → click **Approve (Insurer Decision)** with assessed amount.
- Switch to **Ops** → show **`₹0 Claims Float Held by Paytm`** on `/console/portfolio`.
- Go to **Audit Chain & Rules (`/console/governance`)** → click **Verify Audit Chain** (`VERIFIED · 0 Tampered`). Optionally click **Simulate Tampering (Demo)** → Verify turns red (`BROKEN AT RECORD #N`).

### **4:40 – 5:00 · Close on Honesty & Next Step (`/console/economics` + `/help/grievance`)**
- Flash **Unit Economics (`/console/economics`)**: *"We are honest: the pilot is NOT profitable. Break-even needs ~54,800 active policies at 10% yield."*
- Flash **Grievance (`/help/grievance`)**: *"3-step escalation ladder with official IRDAI Bima Bharosa and Insurance Ombudsman portals."*
- Close: *"Thank you — happy to take tough questions."*

---

## 2. Hard Jury Q&A Answer Sheet (10 Likely Questions)

1. **"Your pilot isn't profitable — why build this?"**  
   *Answer:* Correct — Year-1 is `(₹0.86 Cr)` and break-even needs `~54,800` average active policies at `10%` yield (`~1.10L` at `5%`, `~36,500` at `15%`). That is why we propose a **stage-gated 45-day pilot** (`5,000–10,000` merchants) with hard kill criteria (`≥15%` opt-in, `≥70%` Day-60 retention) before spending scale capital.
2. **"Which insurer is underwriting this?"**  
   *Answer:* Open item in our pitch doc. The prototype uses a fictional mock (*Demo General Insurance Co.*) to prove the clean API/governance boundary. In production, counsel confirms corporate agent vs broker route and selects the insurer that can adapt an existing MSME shop policy fastest.
3. **"Does Paytm hold insurance money or claims float?"**  
   *Answer:* **No — ₹0.** As shown on `/console/portfolio`, Paytm is strictly the distribution interface earning IRDAI-permitted intermediary remuneration. No separate "data fee" is assumed.
4. **"Is AI setting premiums or deciding claims?"**  
   *Answer:* **Never.** `ai.py` cannot read `insurer_rules.yaml`, `sanitize_fnol()` strips any out-of-schema key (`premium_inr`, `claim_decision`), a static unit test enforces module isolation, and Sahayak blocks discount/approval injections before calling any LLM.
5. **"Why did you use a personal UPI ID on the Backup QR?"**  
   *Answer:* Strictly for live demo scannability — real shops use their Paytm merchant VPA. It is saved only in the git-ignored local SQLite DB with no preset amount (`am=`), so scanning opens a standard payment screen without errors.
6. **"Are you using blockchain for the audit log?"**  
   *Answer:* No — calling it blockchain would be buzzword inflation. It is a lightweight **SHA-256 hash-chained, tamper-evident SQLite audit log** (`prev_hash → row_hash`) that verifies live in milliseconds.
7. **"What about device-replacement logistics cost?"**  
   *Answer:* Honest gap in the base P&L — so we built a live **logistics stress-test slider** on `/console/economics` (`5%` loss rate × `1,00,000` policies × `₹1,200/device` = `₹0.60 Cr`, reducing Year-3 contribution from `₹3.30 Cr` to `₹2.70 Cr`).
8. **"How do you handle DPDP privacy and erasure?"**  
   *Answer:* Separate unticked consent gates the 30-day settlement chart and activity band. On `/help/privacy`, merchants can export their full JSON bundle, withdraw consent immediately, or file an erasure request (with honest disclosure that regulated policy/claim records are retained per insurance law).
9. **"What if your AI provider hits rate limits or goes down on stage?"**  
   *Answer:* Provider chain: **Gemini → Groq → deterministic keyless demo rules** for extraction/chat, and **Groq Whisper → Gemini audio** for speech-to-text. Zero single point of failure.
10. **"How do you handle merchant complaints?"**  
    *Answer:* `/help/grievance` implements a 3-step ladder: in-app Zera support → insurer Grievance Redressal Officer → official **IRDAI Bima Bharosa** (`bimabharosa.irdai.gov.in`) and **Insurance Ombudsman** (`cioins.co.in`) portals.

---

## 3. Backup Plan If Venue Wi-Fi Fails
- Everything runs locally on `127.0.0.1` (`FastAPI + SQLite + React`).
- Set `ZERA_AI_MODE=demo` in `apps/api/.env` and restart `uvicorn` — voice samples, Hindi/Marathi/English FNOL extraction, Sahayak FAQ + guardrails, deduction ledger, Insurer Desk, Phone-as-Soundbox, and SHA-256 chain verify **all work 100% offline**.
- If Chrome lacks a Hindi voice for `speechSynthesis`, Phone-as-Soundbox automatically plays a synthesized dual-tone chime and flashes the visual confirmation banner.
