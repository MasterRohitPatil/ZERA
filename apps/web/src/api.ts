async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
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
  seedDemo: () => req<import("./types").Passport>("/api/demo/seed", { method: "POST" }),
  resetDemo: () => req<import("./types").Passport>("/api/demo/reset", { method: "POST" }),
  onboard: (body: {
    shop_name: string;
    owner_name: string;
    language: "hi" | "mr" | "en";
    shop_age_months: number;
    stock_band: import("./types").StockBand;
    device_id: string;
  }) => req<import("./types").Passport>("/api/merchants", { method: "POST", headers: jsonHeaders, body: JSON.stringify(body) }),
  getPassport: (mid: string) => req<import("./types").Passport>(`/api/merchants/${mid}/passport`),
  updatePassport: (mid: string, body: { stock_band?: string; device_id?: string }) =>
    req<import("./types").Passport>(`/api/merchants/${mid}/passport`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  getOffer: (mid: string) => req<import("./types").OfferBundle>(`/api/merchants/${mid}/offer`),
  dismissOffer: (mid: string) =>
    req<import("./types").OfferBundle["suppression"]>(`/api/merchants/${mid}/offer/dismiss`, { method: "POST" }),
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
  getActivity: (mid: string) => req<import("./types").ActivityBand>(`/api/merchants/${mid}/activity`),
  getSettlements: (mid: string) => req<import("./types").SettlementSeries>(`/api/merchants/${mid}/settlements`),
  getPublicRules: () => req<import("./types").PublicRules>("/api/rules/public"),
  getSamples: () => req<Record<string, string>>("/api/samples"),
  transcribeAudio: (mid: string, blob: Blob, language: string) => {
    const fd = new FormData();
    fd.append("file", blob, "report.webm");
    fd.append("language", language);
    return req<{ transcript: string; source: string }>(`/api/merchants/${mid}/claims/transcribe`, {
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
  submitClaim: (mid: string, fnol: import("./types").ClaimDraft["fnol"]) =>
    req<import("./types").ClaimSubmitResult>(`/api/merchants/${mid}/claims`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(fnol),
    }),
  getClaims: (mid: string) => req<import("./types").ClaimRecord[]>(`/api/merchants/${mid}/claims`),
  getTickets: (mid: string) => req<import("./types").RestartTicket[]>(`/api/merchants/${mid}/tickets`),
  startRestart: (mid: string) =>
    req<import("./types").RestartTicket>(`/api/merchants/${mid}/restart`, { method: "POST" }),
  getAudit: (mid: string) => req<import("./types").AuditRow[]>(`/api/merchants/${mid}/audit`),
  getEconomics: (daily: number, yieldPct: number, deviceCost: number, lossRate: number) =>
    req<import("./types").EconomicsData>(
      `/api/economics?daily_inr=${daily}&yield_pct=${yieldPct}&device_cost_inr=${deviceCost}&device_loss_rate_pct=${lossRate}`
    ),
  getPilot: () => req<import("./types").PilotData>("/api/pilot"),
};
