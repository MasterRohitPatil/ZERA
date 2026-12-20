let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {};
  if (init?.headers) {
    Object.assign(headers, init.headers as Record<string, string>);
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) msg = String(body.detail);
    } catch {
      /* ignore parse error */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

const jsonHeaders = { "Content-Type": "application/json" };

export const api = {
  health: () => req<import("./types").HealthInfo>("/api/health"),
  authMe: () => req<{ role: import("./types").Role; merchant_id: string | null }>("/api/auth/me"),
  login: (identifier: string) =>
    req<import("./types").Passport>("/api/auth/login", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ identifier }),
    }),
  demoToken: (role: import("./types").Role, merchant_id?: string | null) =>
    req<{ access_token: string; role: import("./types").Role; merchant_id: string | null }>("/api/auth/demo-token", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ role, merchant_id: merchant_id ?? null }),
    }),
  seedDemo: () => req<import("./types").Passport>("/api/demo/seed", { method: "POST" }),
  resetDemo: () => req<import("./types").Passport>("/api/demo/reset", { method: "POST" }),
  onboard: (body: {
    shop_name: string;
    owner_name: string;
    language: import("./types").Lang;
    shop_age_months: number;
    stock_band: import("./types").StockBand;
    device_id: string;
    phone?: string;
    shop_type?: string;
    gstin?: string;
    pan_no?: string;
    aadhaar_no?: string;
    shop_established?: string;
  }) => req<import("./types").Passport>("/api/merchants", { method: "POST", headers: jsonHeaders, body: JSON.stringify(body) }),
  getPassport: (mid: string) => req<import("./types").Passport>(`/api/merchants/${mid}/passport`),
  getPassportKyc: (mid: string) => req<import("./types").PassportKyc>(`/api/merchants/${mid}/passport/kyc`),
  updatePassport: (mid: string, body: { stock_band?: string; device_id?: string }) =>
    req<import("./types").Passport>(`/api/merchants/${mid}/passport`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  setUpi: (mid: string, upi_id: string) =>
    req<import("./types").Passport>(`/api/merchants/${mid}/upi`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify({ upi_id }),
    }),
  getCertificate: (mid: string) => req<import("./types").CertificateData>(`/api/merchants/${mid}/certificate`),
  getOffer: (mid: string, season = "auto") =>
    req<import("./types").OfferBundle>(`/api/merchants/${mid}/offer?season=${encodeURIComponent(season)}`),
  dismissOffer: (mid: string) =>
    req<import("./types").OfferBundle["suppression"]>(`/api/merchants/${mid}/offer/dismiss`, { method: "POST" }),
  resetOfferNudges: (mid: string) =>
    req<import("./types").OfferBundle["suppression"]>(`/api/merchants/${mid}/offer/reset-nudges`, { method: "POST" }),
  getConsents: (mid: string) => req<import("./types").ConsentState>(`/api/merchants/${mid}/consents`),
  setConsent: (mid: string, kind: "policy_terms" | "settlement_data", granted: boolean) =>
    req(`/api/merchants/${mid}/consents`, { method: "POST", headers: jsonHeaders, body: JSON.stringify({ kind, granted }) }),
  getPolicy: (mid: string) => req<import("./types").Policy | null>(`/api/merchants/${mid}/policy`),
  optIn: (mid: string, acknowledged_total_premium_inr: number) =>
    req<import("./types").Policy>(`/api/merchants/${mid}/policy`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ acknowledged_total_premium_inr }),
    }),
  cancelPolicy: (mid: string) => req<import("./types").Policy>(`/api/merchants/${mid}/policy`, { method: "DELETE" }),
  setPause: (mid: string, paused: boolean) =>
    req<import("./types").Policy>(`/api/merchants/${mid}/policy/pause`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ paused }),
    }),
  getTopUps: (mid: string) => req<import("./types").TopUpRecord[]>(`/api/merchants/${mid}/topups`),
  buyTopUp: (mid: string, season: "diwali" | "monsoon", acknowledged_total_premium_inr: number) =>
    req<import("./types").TopUpRecord>(`/api/merchants/${mid}/topups`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ season, acknowledged_total_premium_inr }),
    }),
  getLedger: (mid: string) => req<import("./types").LedgerData>(`/api/merchants/${mid}/ledger`),
  simulateDeduction: (mid: string, settlement_inr: number, day_date?: string) =>
    req(`/api/merchants/${mid}/ledger/simulate`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ settlement_inr, day_date }),
    }),
  getActivity: (mid: string) => req<import("./types").ActivityBand>(`/api/merchants/${mid}/activity`),
  getSettlements: (mid: string) => req<import("./types").SettlementSeries>(`/api/merchants/${mid}/settlements`),
  getPublicRules: () => req<import("./types").PublicRules>("/api/rules/public"),
  getSamples: () => req<Record<string, string>>("/api/samples"),
  transcribeAudio: (mid: string, blob: Blob, language = "") => {
    const fd = new FormData();
    fd.append("file", blob, "report.webm");
    if (language) fd.append("language", language);
    return req<import("./types").TranscribeResult>(`/api/merchants/${mid}/claims/transcribe`, {
      method: "POST",
      body: fd,
    });
  },
  draftClaim: (mid: string, transcript: string) =>
    req<import("./types").ClaimDraft>(`/api/merchants/${mid}/claims/draft`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ transcript }),
    }),
  submitClaim: (mid: string, fnol: import("./types").ClaimDraft["fnol"], evidence: import("./types").EvidenceItem[] = []) =>
    req<import("./types").ClaimSubmitResult>(`/api/merchants/${mid}/claims`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ ...fnol, evidence }),
    }),
  replyClaim: (mid: string, cid: string, message: string, evidence: import("./types").EvidenceItem[] = []) =>
    req<import("./types").ClaimRecord>(`/api/merchants/${mid}/claims/${cid}/reply`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ message, evidence }),
    }),
  getClaims: (mid: string) => req<import("./types").ClaimRecord[]>(`/api/merchants/${mid}/claims`),
  getTickets: (mid: string) => req<import("./types").RestartTicket[]>(`/api/merchants/${mid}/tickets`),
  startRestart: (mid: string) =>
    req<import("./types").RestartTicket>(`/api/merchants/${mid}/restart`, { method: "POST" }),
  getBackupPayments: (mid: string) => req<import("./types").BackupPaymentsData>(`/api/merchants/${mid}/restart/payments`),
  simulateBackupPayment: (mid: string, amount_inr: number, payer_label = "Counter Customer") =>
    req<import("./types").BackupPaymentsData>(`/api/merchants/${mid}/restart/simulate-payment`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ amount_inr, payer_label }),
    }),
  chatSahayak: (mid: string, message: string, language: import("./types").Lang) =>
    req<{ reply: string; source: string; guardrail_triggered: boolean; suggested_route?: string | null }>(
      `/api/merchants/${mid}/chat`,
      { method: "POST", headers: jsonHeaders, body: JSON.stringify({ message, language }) }
    ),
  getNotifications: (mid: string) => req<import("./types").NotificationFeed>(`/api/merchants/${mid}/notifications`),
  markNotificationsRead: (mid: string) =>
    req<{ ok: boolean }>(`/api/merchants/${mid}/notifications/read`, { method: "POST" }),
  getGrievances: (mid: string) => req<import("./types").GrievanceData>(`/api/merchants/${mid}/grievances`),
  fileGrievance: (mid: string, body: { category: string; subject: string; description: string }) =>
    req<import("./types").GrievanceData>(`/api/merchants/${mid}/grievances`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  escalateGrievance: (mid: string, gid: string) =>
    req<import("./types").GrievanceData>(`/api/merchants/${mid}/grievances/${gid}/escalate`, { method: "POST" }),
  exportPrivacyData: (mid: string) => req<Record<string, unknown>>(`/api/merchants/${mid}/privacy/export`),
  getPrivacyRequests: (mid: string) => req<import("./types").PrivacyRequest[]>(`/api/merchants/${mid}/privacy/requests`),
  requestErasure: (mid: string, note = "") =>
    req<import("./types").PrivacyRequest[]>(`/api/merchants/${mid}/privacy/erasure-request`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ note }),
    }),
  getAudit: (mid: string) => req<import("./types").AuditRow[]>(`/api/merchants/${mid}/audit`),
  getAllAudit: () => req<import("./types").AuditRow[]>("/api/audit/all"),
  verifyAudit: () => req<import("./types").AuditVerifyResult>("/api/audit/verify"),
  tamperAuditDemo: () => req<{ tampered_id: number; message: string }>("/api/demo/tamper-audit", { method: "POST" }),
  restoreAuditDemo: () =>
    req<{ restored_count: number; verify: import("./types").AuditVerifyResult }>("/api/demo/restore-audit", {
      method: "POST",
    }),
  insurerClaims: () => req<import("./types").ClaimRecord[]>("/api/insurer/claims"),
  insurerDecide: (
    cid: string,
    body: {
      decision: "approved" | "needs_info" | "declined";
      assessed_amount_inr?: number | null;
      note: string;
      reason_code?: string;
      requested_info?: string;
    }
  ) =>
    req<import("./types").ClaimRecord>(`/api/insurer/claims/${cid}/decide`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  opsPortfolio: () => req<import("./types").OpsPortfolio>("/api/ops/portfolio"),
  opsTickets: () => req<import("./types").OpsTicketRow[]>("/api/ops/tickets"),
  opsUpdateTicket: (tid: string, body: { status: "requested" | "dispatched" | "delivered"; note?: string }) =>
    req<import("./types").OpsTicketRow>(`/api/ops/tickets/${tid}/status`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  partnerGrievances: () => req<import("./types").PartnerGrievanceRow[]>("/api/partner/grievances"),
  partnerResolveGrievance: (gid: string, resolution_note: string) =>
    req<import("./types").PartnerGrievanceRow>(`/api/partner/grievances/${gid}/resolve`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ resolution_note }),
    }),
  getEconomics: (daily: number, yieldPct: number, deviceCost: number, lossRate: number) =>
    req<import("./types").EconomicsData>(
      `/api/economics?daily_inr=${daily}&yield_pct=${yieldPct}&device_cost_inr=${deviceCost}&device_loss_rate_pct=${lossRate}`
    ),
  getPilot: () => req<import("./types").PilotData>("/api/pilot"),
};
