export type Lang = "en" | "hi" | "mr";
export type StockBand = "low" | "mid" | "high";
export type Role = "merchant" | "insurer" | "ops";

export interface HealthInfo {
  ok: boolean;
  ai_mode: string;
  primary_provider?: "gemini" | "groq" | "demo";
  live_key_present: boolean;
  providers?: { gemini: boolean; groq: boolean };
  demo_auth_enabled?: boolean;
}

export interface Passport {
  id: string;
  merchant_id: string;
  version: number;
  shop_name: string;
  owner_name: string;
  phone?: string;
  shop_type?: string;
  gstin?: string;
  pan_no?: string;
  aadhaar_no?: string;
  shop_established?: string;
  language: Lang;
  shop_age_months?: number;
  stock_band: StockBand;
  device_id: string;
  upi_id?: string;
  seal_hash?: string;
  seal_valid?: boolean;
  created_at: string;
  access_token?: string;
  role?: Role;
  kyc_masked?: boolean;
}

export interface PassportKyc {
  merchant_id: string;
  phone: string;
  gstin: string;
  pan_no: string;
  aadhaar_no: string;
  aadhaar_note: string;
}

export interface EvidenceItem {
  name: string;
  kind: string;
}

export interface TranscribeResult {
  transcript: string;
  english_transcript: string;
  original_transcript: string;
  detected_language: string;
  source: string;
}

export interface Offer {
  product: string;
  insurer: string;
  stock_band: StockBand;
  daily_amount_inr: number;
  cover_period_days: number;
  total_premium_inr: number;
  sum_insured_inr: number;
  covers: string[];
  exclusions: string[];
  start_date: string;
  cancel_anytime: boolean;
  notice: string;
}

export interface SeasonalTopUpOffer {
  season: "diwali" | "monsoon";
  id: string;
  name: string;
  daily_amount_inr: number;
  cover_period_days: number;
  total_premium_inr: number;
  extra_sum_insured_inr: number;
  message: string;
}

export interface OfferBundle {
  offer: Offer;
  nudge: SeasonalTopUpOffer | null;
  suppression: { dismissal_count: number; suppressed: boolean; note: string | null };
}

export interface TopUpRecord {
  id: string;
  merchant_id: string;
  policy_id: string;
  kind: string;
  name: string;
  daily_amount_inr: number;
  cover_period_days: number;
  total_premium_inr: number;
  extra_sum_insured_inr: number;
  status: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface ConsentState {
  policy_terms: boolean;
  settlement_data: boolean;
}

export interface Policy {
  id: string;
  merchant_id: string;
  passport_id: string;
  status: string;
  daily_amount_inr: number;
  total_premium_inr: number;
  sum_insured_inr: number;
  start_date: string;
  end_date: string;
  created_at: string;
  cancelled_at: string | null;
  paused?: boolean;
  missed_days?: number;
  paid_inr?: number;
}

export interface DeductionRow {
  id: string;
  merchant_id: string;
  policy_id: string;
  day_date: string;
  settlement_inr: number;
  deducted_inr: number;
  net_credit_inr: number;
  paid_total_inr: number;
  status: string;
  note: string;
  created_at: string;
}

export interface LedgerData {
  simulated_mandate: boolean;
  rules: {
    min_settlement_for_deduction_inr?: number;
    grace_missed_days?: number;
    lapse_missed_days?: number;
    allow_catchup?: boolean;
  };
  policy: Policy | null;
  remaining_inr: number;
  rows: DeductionRow[];
}

export interface ActivityBand {
  band: StockBand | null;
  avg_daily_settlement_inr?: number;
  days_used?: number;
  synthetic?: boolean;
  note?: string;
  reason?: string;
}

export interface ClaimDraft {
  prefill: {
    shop_name: string;
    stock_band: StockBand;
    device_id: string;
    policy_id: string;
    sum_insured_inr: number;
    passport_version: number;
    seal_short?: string;
  };
  fnol: {
    loss_type: string;
    loss_date: string | null;
    description: string;
    estimated_loss_inr: number | null;
    confidence: number;
  };
  source: string;
  needs_review: boolean;
}

export interface ClaimEvent {
  id: string;
  claim_id: string;
  actor_role: string;
  status: string;
  assessed_amount_inr: number | null;
  note: string;
  created_at: string;
}

export interface RestartTicket {
  ticket_id?: string;
  id?: string;
  status: string;
  backup_qr_payload?: string;
  backup_qr_note?: string;
  device_id?: string;
  eta_working_days?: [number, number];
  eta_note?: string;
  created_at?: string;
  detail?: {
    device_id: string;
    eta_working_days: [number, number];
    eta_note: string;
  };
}

export interface BackupPaymentsData {
  simulated: boolean;
  total_inr: number;
  count: number;
  items: Array<{
    id: string;
    amount_inr: number;
    payer_label: string;
    spoken_text: string;
    created_at: string;
  }>;
}

export interface ClaimSubmitResult {
  claim_id: string;
  insurer_ref: string;
  status: string;
  message: string;
  restart: RestartTicket | null;
}

export interface StageStep {
  key: string;
  label: string;
  state: "done" | "active" | "action_required" | "pending" | "declined";
}

export interface ClaimRecord {
  id: string;
  merchant_id: string;
  policy_id: string;
  fnol: ClaimDraft["fnol"];
  status: string;
  insurer_ref: string;
  created_at: string;
  evidence?: EvidenceItem[];
  payout_utr?: string;
  reason_code?: string;
  requested_info?: string;
  request_reason?: string;
  stage_tracker?: StageStep[];
  estimated_time_note?: string;
  delay_status?: "on_track" | "waiting_merchant" | "delayed" | "completed";
  hours_in_process?: number;
  sla_days_remaining?: number;
  max_cover_inr?: number;
  fraud_flags?: string[];
  events?: ClaimEvent[];
  passport?: {
    shop_name: string;
    owner_name: string;
    device_id: string;
    stock_band: StockBand;
    version: number;
    seal_hash: string;
    seal_valid: boolean;
  };
}

export interface AuditRow {
  id: number;
  merchant_id: string;
  event: string;
  payload: Record<string, unknown>;
  created_at: string;
  prev_hash?: string;
  row_hash?: string;
  actor_role?: string;
  actor_id?: string;
}

export interface AuditVerifyResult {
  valid: boolean;
  checked_rows: number;
  broken_at_id: number | null;
  latest_hash: string;
  reason: string;
}

export interface NotificationFeed {
  unread_count: number;
  items: Array<{
    id: string;
    kind: string;
    title: string;
    body: string;
    is_read: boolean;
    created_at: string;
  }>;
}

export interface GrievancePortal {
  name: string;
  url: string;
  note: string;
}

export interface GrievanceData {
  items: Array<{
    id: string;
    category: string;
    subject: string;
    description: string;
    status: string;
    escalation_level: number;
    resolution_note: string;
    created_at: string;
  }>;
  external_portals: GrievancePortal[];
}

export interface PrivacyRequest {
  id: string;
  kind: string;
  status: string;
  note: string;
  created_at: string;
}

export interface CertificateData {
  passport: Passport;
  seal_valid: boolean;
  policy: Policy | null;
  topups: TopUpRecord[];
  insurer: string;
  product: string;
  uin?: string;
  base_product_ref?: string;
  free_look_days?: number;
  pro_rata_note?: string;
  gst_breakdown?: { gst_rate_pct: number; base_inr: number; gst_inr: number; total_inr: number } | null;
  disclaimer: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  source?: string;
  guardrail_triggered?: boolean;
  suggested_route?: string | null;
}

export interface OpsPortfolio {
  synthetic_baseline: boolean;
  claims_float_held_by_paytm_inr: number;
  live: {
    merchants: number;
    active_policies: number;
    claims_filed: number;
    claims_approved: number;
    claims_declined: number;
    open_grievances: number;
    sahayak_guardrails_triggered: number;
    simulated_deductions_inr: number;
  };
  live_funnel?: {
    onboarded: number;
    consented_terms: number;
    active_policies: number;
    claims_filed: number;
    claims_approved: number;
  };
  premium_remittance?: {
    collected_inr: number;
    remitted_to_insurer_inr: number;
    held_by_paytm_inr: number;
  };
  live_merchants?: Array<{
    merchant_id: string;
    shop_name: string;
    owner_name: string;
    stock_band: string;
    device_id: string;
    policy_status: string;
    paid_inr: number;
    total_premium_inr: number;
    claims_count: number;
  }>;
  process_tracker?: Array<{
    kind: "claim" | "ticket";
    ref: string;
    shop_name: string;
    stage: string;
    status: string;
    eta_note: string;
    delay_status: "on_track" | "waiting_merchant" | "delayed" | "completed";
    hours_elapsed: number;
  }>;
  synthetic_pilot_cohort: {
    active_policies: number;
    annualised_gwp_cr: number;
    claims_filed: number;
    claims_under_review: number;
    claims_approved: number;
    claims_declined: number;
    estimated_loss_ratio_pct: number;
    avg_claim_ack_minutes: number;
  };
  note: string;
}

export interface EconomicsData {
  assumptions: { daily_inr: number; yield_pct: number };
  years: Array<{
    year: number;
    avg_policies: number;
    gwp_cr: number;
    revenue_cr: number;
    opex_cr: number;
    contribution_cr: number;
  }>;
  market: {
    year1: { policies: number; gwp_cr: number; paytm_cr: number };
    year2: { policies: number; gwp_cr: number; paytm_cr: number };
  };
  breakeven_policies: number;
  device_logistics_sensitivity: {
    device_cost_inr: number;
    device_loss_rate_pct: number;
    year3_replacements: number;
    year3_logistics_cost_cr: number;
    adjusted_year3_contribution_cr: number;
  };
  verdict: string;
}

export interface PilotData {
  targets: Record<string, { value: number; kind: string }>;
  cohort: {
    synthetic: boolean;
    label: string;
    cities: string[];
    invited_total: number;
    duration_days: number;
    arms: Array<{
      id: string;
      name: string;
      invited: number;
      opted_in: number;
      optin_pct: number;
      day60_active_pct: number;
      median_fnol_seconds: number;
      median_qr_reactivation_minutes: number;
      voice_completion_pct: number;
      collection_success_pct: number;
      cancellation_pct: number;
      complaint_rate_per_1000: number;
    }>;
    language_guardrails: Array<{
      language: string;
      label: string;
      voice_completion_pct: number;
      comprehension_pass_pct: number;
      insurer_ack_median_minutes: number;
    }>;
  };
}

export interface SettlementSeries {
  consented: boolean;
  synthetic?: boolean;
  reason?: string;
  days: Array<{
    date: string;
    amount_inr: number;
    txn_count: number;
  }>;
}

export interface OpsTicketRow {
  id: string;
  merchant_id: string;
  shop_name?: string;
  owner_name?: string;
  claim_id?: string | null;
  kind: string;
  status: string;
  detail: { device_id?: string; eta_working_days?: [number, number]; eta_note?: string; ops_note?: string };
  created_at: string;
}

export interface PartnerGrievanceRow {
  id: string;
  merchant_id: string;
  shop_name?: string;
  owner_name?: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  escalation_level: number;
  resolution_note: string;
  created_at: string;
}

export interface PublicRules {
  product: {
    name: string;
    insurer: string;
    cover_period_days: number;
    settlement_linked_daily_inr: Record<StockBand, number>;
    sum_insured_inr: Record<StockBand, number>;
    covers: string[];
    exclusions: string[];
  };
  eligibility: {
    min_shop_age_months: number;
    allowed_stock_bands: StockBand[];
    device_required: boolean;
  };
  grievance?: {
    external_portals?: GrievancePortal[];
  };
}
