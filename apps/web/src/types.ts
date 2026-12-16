export type Lang = "en" | "hi";
export type StockBand = "low" | "mid" | "high";

export interface HealthInfo {
  ok: boolean;
  ai_mode: string;
  live_key_present: boolean;
}

export interface Passport {
  id: string;
  merchant_id: string;
  version: number;
  shop_name: string;
  owner_name: string;
  language: "hi" | "mr" | "en";
  stock_band: StockBand;
  device_id: string;
  created_at: string;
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

export interface OfferBundle {
  offer: Offer;
  nudge: { season: string; message: string } | null;
  suppression: { dismissal_count: number; suppressed: boolean; note: string | null };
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

export interface ClaimSubmitResult {
  claim_id: string;
  insurer_ref: string;
  status: string;
  message: string;
  restart: RestartTicket | null;
}

export interface ClaimRecord {
  id: string;
  merchant_id: string;
  policy_id: string;
  fnol: ClaimDraft["fnol"];
  status: string;
  insurer_ref: string;
  created_at: string;
}

export interface AuditRow {
  id: number;
  merchant_id: string;
  event: string;
  payload: Record<string, unknown>;
  created_at: string;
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
}
