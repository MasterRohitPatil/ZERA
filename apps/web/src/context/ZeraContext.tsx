import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setApiToken } from "../api";
import type {
  ActivityBand,
  AuditRow,
  AuditVerifyResult,
  BackupPaymentsData,
  ClaimDraft,
  ClaimRecord,
  ClaimSubmitResult,
  ConsentState,
  HealthInfo,
  Lang,
  LedgerData,
  NotificationFeed,
  OfferBundle,
  Passport,
  PilotData,
  Policy,
  PublicRules,
  RestartTicket,
  Role,
  SettlementSeries,
  StockBand,
  TopUpRecord,
} from "../types";

export interface ToastItem {
  id: number;
  kind: "success" | "info" | "warning" | "error";
  text: string;
}

interface OnboardPayload {
  shop_name: string;
  owner_name: string;
  language: Lang;
  shop_age_months: number;
  stock_band: StockBand;
  device_id: string;
}

interface ZeraContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  role: Role;
  token: string | null;
  switchRole: (role: Role) => Promise<void>;
  health: HealthInfo | null;
  passport: Passport | null;
  offerBundle: OfferBundle | null;
  seasonPreview: "auto" | "diwali" | "monsoon";
  setSeasonPreview: (s: "auto" | "diwali" | "monsoon") => Promise<void>;
  consents: ConsentState;
  policy: Policy | null;
  topups: TopUpRecord[];
  ledger: LedgerData | null;
  activity: ActivityBand | null;
  settlements: SettlementSeries | null;
  samples: Record<string, string>;
  claims: ClaimRecord[];
  tickets: RestartTicket[];
  latestRestart: RestartTicket | null;
  backupPayments: BackupPaymentsData | null;
  notifications: NotificationFeed;
  audit: AuditRow[];
  auditVerify: AuditVerifyResult | null;
  pilot: PilotData | null;
  publicRules: PublicRules | null;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
  pushToast: (kind: ToastItem["kind"], text: string) => void;
  busy: boolean;
  error: string | null;
  clearError: () => void;
  demoSteps: Array<{ id: string; label: string; done: boolean; to: string }>;
  seedDemo: () => Promise<Passport | undefined>;
  resetDemo: () => Promise<Passport | undefined>;
  clearMerchantLocal: () => void;
  onboard: (data: OnboardPayload) => Promise<Passport | undefined>;
  updateBand: (band: StockBand) => Promise<void>;
  saveUpi: (upiId: string) => Promise<Passport | undefined>;
  toggleConsent: (kind: "policy_terms" | "settlement_data", granted: boolean) => Promise<void>;
  dismissOffer: () => Promise<void>;
  optIn: (totalPremium: number) => Promise<Policy | undefined>;
  cancelPolicy: () => Promise<void>;
  buyTopUp: (season: "diwali" | "monsoon", totalPremium: number) => Promise<void>;
  simulateDeduction: (settlementInr: number) => Promise<void>;
  setPause: (paused: boolean) => Promise<void>;
  transcribeAudio: (blob: Blob, language: string) => Promise<string>;
  draftClaim: (transcript: string) => Promise<ClaimDraft>;
  submitClaim: (fnol: ClaimDraft["fnol"]) => Promise<ClaimSubmitResult>;
  replyClaim: (cid: string, message: string) => Promise<void>;
  triggerRestart: () => Promise<RestartTicket | undefined>;
  simulateBackupPayment: (amountInr: number, payerLabel?: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  refreshMerchant: () => Promise<void>;
  runAuditVerify: () => Promise<AuditVerifyResult | undefined>;
}

const ZeraContext = createContext<ZeraContextValue | null>(null);
let toastCounter = 1;

export function ZeraProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [role, setRole] = useState<Role>("merchant");
  const [token, setToken] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [passport, setPassport] = useState<Passport | null>(null);
  const [offerBundle, setOfferBundle] = useState<OfferBundle | null>(null);
  const [seasonPreview, setSeasonPreviewState] = useState<"auto" | "diwali" | "monsoon">("diwali");
  const [consents, setConsents] = useState<ConsentState>({ policy_terms: false, settlement_data: false });
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [topups, setTopups] = useState<TopUpRecord[]>([]);
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [activity, setActivity] = useState<ActivityBand | null>(null);
  const [settlements, setSettlements] = useState<SettlementSeries | null>(null);
  const [samples, setSamples] = useState<Record<string, string>>({});
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [tickets, setTickets] = useState<RestartTicket[]>([]);
  const [latestRestart, setLatestRestart] = useState<RestartTicket | null>(null);
  const [backupPayments, setBackupPayments] = useState<BackupPaymentsData | null>(null);
  const [notifications, setNotifications] = useState<NotificationFeed>({ unread_count: 0, items: [] });
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [auditVerify, setAuditVerify] = useState<AuditVerifyResult | null>(null);
  const [pilot, setPilot] = useState<PilotData | null>(null);
  const [publicRules, setPublicRules] = useState<PublicRules | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pushToast = useCallback((kind: ToastItem["kind"], text: string) => {
    const id = toastCounter++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyAuth = useCallback((newToken: string | null, newRole: Role) => {
    setApiToken(newToken);
    setToken(newToken);
    setRole(newRole);
    try {
      if (newToken) {
        sessionStorage.setItem("zera_token", newToken);
        sessionStorage.setItem("zera_role", newRole);
      } else {
        sessionStorage.removeItem("zera_token");
        sessionStorage.removeItem("zera_role");
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const syncMerchant = useCallback(async (mid: string, season = seasonPreview) => {
    const [p, off, con, pol, tops, led, act, setts, clm, tkt, bpay, ntf, aud] = await Promise.all([
      api.getPassport(mid),
      api.getOffer(mid, season),
      api.getConsents(mid),
      api.getPolicy(mid),
      api.getTopUps(mid),
      api.getLedger(mid),
      api.getActivity(mid),
      api.getSettlements(mid),
      api.getClaims(mid),
      api.getTickets(mid),
      api.getBackupPayments(mid),
      api.getNotifications(mid),
      api.getAudit(mid),
    ]);
    setPassport(p);
    setOfferBundle(off);
    setConsents(con);
    setPolicy(pol);
    setTopups(tops);
    setLedger(led);
    setActivity(act);
    setSettlements(setts);
    setClaims(clm);
    setTickets(tkt);
    setBackupPayments(bpay);
    setNotifications(ntf);
    setAudit(aud);
  }, [seasonPreview]);

  useEffect(() => {
    void (async () => {
      try {
        const [h, s, pil, pub] = await Promise.all([
          api.health(),
          api.getSamples(),
          api.getPilot(),
          api.getPublicRules(),
        ]);
        setHealth(h);
        setSamples(s);
        setPilot(pil);
        setPublicRules(pub);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to reach API");
      }
    })();
  }, []);

  async function runAction<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Action failed";
      setError(msg);
      pushToast("error", msg);
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  const switchRole = async (nextRole: Role) => {
    await runAction(async () => {
      const targetMid = nextRole === "merchant" ? passport?.merchant_id ?? null : null;
      const res = await api.demoToken(nextRole, targetMid);
      applyAuth(res.access_token, res.role);
      if (nextRole === "merchant" && res.merchant_id) {
        await syncMerchant(res.merchant_id);
      }
      pushToast("info", `Switched role to ${nextRole.toUpperCase()}`);
    });
  };

  const seedDemo = async () =>
    runAction(async () => {
      const p = await api.seedDemo();
      if (p.access_token) applyAuth(p.access_token, "merchant");
      setLatestRestart(null);
      await syncMerchant(p.merchant_id);
      pushToast("success", "Loaded Sharma Kirana & General Store");
      return p;
    });

  const resetDemo = async () =>
    runAction(async () => {
      const p = await api.resetDemo();
      if (p.access_token) applyAuth(p.access_token, "merchant");
      setLatestRestart(null);
      setAuditVerify(null);
      await syncMerchant(p.merchant_id);
      pushToast("info", "Sandbox reset to clean state");
      return p;
    });

  const clearMerchantLocal = () => {
    setPassport(null);
    setOfferBundle(null);
    setConsents({ policy_terms: false, settlement_data: false });
    setPolicy(null);
    setTopups([]);
    setLedger(null);
    setActivity(null);
    setSettlements(null);
    setClaims([]);
    setTickets([]);
    setLatestRestart(null);
    setBackupPayments(null);
    setNotifications({ unread_count: 0, items: [] });
    setAudit([]);
    setError(null);
  };

  const onboard = async (data: OnboardPayload) =>
    runAction(async () => {
      const p = await api.onboard(data);
      if (p.access_token) applyAuth(p.access_token, "merchant");
      setLatestRestart(null);
      await syncMerchant(p.merchant_id);
      pushToast("success", `Passport v1 minted for ${p.shop_name}`);
      return p;
    });

  const updateBand = async (band: StockBand) => {
    if (!passport) return;
    await runAction(async () => {
      await api.updatePassport(passport.merchant_id, { stock_band: band });
      await syncMerchant(passport.merchant_id);
      pushToast("success", `Updated Passport stock band to ${band.toUpperCase()}`);
    });
  };

  const saveUpi = async (upiId: string) => {
    if (!passport) return undefined;
    return runAction(async () => {
      const p = await api.setUpi(passport.merchant_id, upiId);
      await syncMerchant(passport.merchant_id);
      pushToast("success", upiId.trim() ? "Counter UPI ID saved to local DB" : "Reverted to demo UPI ID");
      return p;
    });
  };

  const setSeasonPreview = async (season: "auto" | "diwali" | "monsoon") => {
    setSeasonPreviewState(season);
    if (passport && (role === "merchant" || role === "ops")) {
      await syncMerchant(passport.merchant_id, season);
    }
  };

  const toggleConsent = async (kind: "policy_terms" | "settlement_data", granted: boolean) => {
    if (!passport) return;
    await runAction(async () => {
      await api.setConsent(passport.merchant_id, kind, granted);
      await syncMerchant(passport.merchant_id);
      pushToast("info", `${kind === "policy_terms" ? "Policy terms" : "DPDP settlement"} consent ${granted ? "granted" : "withdrawn"}`);
    });
  };

  const dismissOffer = async () => {
    if (!passport) return;
    await runAction(async () => {
      await api.dismissOffer(passport.merchant_id);
      await syncMerchant(passport.merchant_id);
      pushToast("info", "Offer dismissed");
    });
  };

  const optIn = async (totalPremium: number) => {
    if (!passport) return undefined;
    return runAction(async () => {
      const pol = await api.optIn(passport.merchant_id, totalPremium);
      await syncMerchant(passport.merchant_id);
      pushToast("success", `Policy active (₹${totalPremium.toLocaleString("en-IN")} annual cap disclosed)`);
      return pol;
    });
  };

  const cancelPolicy = async () => {
    if (!passport) return;
    await runAction(async () => {
      await api.cancelPolicy(passport.merchant_id);
      await syncMerchant(passport.merchant_id);
      pushToast("warning", "Policy cancelled on merchant request");
    });
  };

  const buyTopUp = async (season: "diwali" | "monsoon", totalPremium: number) => {
    if (!passport) return;
    await runAction(async () => {
      await api.buyTopUp(passport.merchant_id, season, totalPremium);
      await syncMerchant(passport.merchant_id);
      pushToast("success", `${season.toUpperCase()} seasonal top-up activated`);
    });
  };

  const simulateDeduction = async (settlementInr: number) => {
    if (!passport) return;
    await runAction(async () => {
      await api.simulateDeduction(passport.merchant_id, settlementInr);
      await syncMerchant(passport.merchant_id);
      pushToast("info", `Simulated ₹${settlementInr.toLocaleString("en-IN")} settlement day`);
    });
  };

  const setPause = async (paused: boolean) => {
    if (!passport) return;
    await runAction(async () => {
      await api.setPause(passport.merchant_id, paused);
      await syncMerchant(passport.merchant_id);
      pushToast("info", paused ? "Daily deductions paused" : "Daily deductions resumed");
    });
  };

  const transcribeAudio = async (blob: Blob, language: string) => {
    if (!passport) return "";
    const res = await api.transcribeAudio(passport.merchant_id, blob, language);
    return res.transcript;
  };

  const draftClaim = async (transcript: string) => {
    if (!passport) throw new Error("Load or create a Dukaan Passport first.");
    const res = await runAction(() => api.draftClaim(passport.merchant_id, transcript));
    if (!res) throw new Error("Failed to draft claim");
    await syncMerchant(passport.merchant_id);
    return res;
  };

  const submitClaim = async (fnol: ClaimDraft["fnol"]) => {
    if (!passport) throw new Error("Load or create a Dukaan Passport first.");
    const res = await runAction(() => api.submitClaim(passport.merchant_id, fnol));
    if (!res) throw new Error("Failed to submit claim");
    if (res.restart) setLatestRestart(res.restart);
    await syncMerchant(passport.merchant_id);
    pushToast("success", `FNOL acknowledged: ${res.insurer_ref}`);
    return res;
  };

  const replyClaim = async (cid: string, message: string) => {
    if (!passport) return;
    await runAction(async () => {
      await api.replyClaim(passport.merchant_id, cid, message);
      await syncMerchant(passport.merchant_id);
      pushToast("success", "Reply sent to insurer");
    });
  };

  const triggerRestart = async () => {
    if (!passport) return undefined;
    return runAction(async () => {
      const tkt = await api.startRestart(passport.merchant_id);
      setLatestRestart(tkt);
      await syncMerchant(passport.merchant_id);
      pushToast("success", `Replacement ticket ${tkt.ticket_id ?? tkt.id} opened`);
      return tkt;
    });
  };

  const simulateBackupPayment = async (amountInr: number, payerLabel = "Counter Customer") => {
    if (!passport) return;
    await runAction(async () => {
      const res = await api.simulateBackupPayment(passport.merchant_id, amountInr, payerLabel);
      setBackupPayments(res);
      pushToast("success", `Simulated ₹${amountInr} backup payment`);
    });
  };

  const markAllRead = async () => {
    if (!passport) return;
    await api.markNotificationsRead(passport.merchant_id);
    setNotifications(await api.getNotifications(passport.merchant_id));
  };

  const refreshMerchant = async () => {
    if (passport && (role === "merchant" || role === "ops")) {
      await syncMerchant(passport.merchant_id);
    }
  };

  const runAuditVerify = async () =>
    runAction(async () => {
      const res = await api.verifyAudit();
      setAuditVerify(res);
      pushToast(res.valid ? "success" : "error", res.valid ? `Chain verified (${res.checked_rows} rows)` : `Chain broken at #${res.broken_at_id}`);
      return res;
    });

  const demoSteps = [
    { id: "load", label: "1. Load Demo Shop", done: Boolean(passport), to: "/merchant" },
    { id: "consent", label: "2. Grant Consents", done: consents.policy_terms && consents.settlement_data, to: "/merchant/cover" },
    { id: "policy", label: "3. Activate Cover", done: Boolean(policy), to: "/merchant/cover" },
    { id: "ledger", label: "4. Run Deduction", done: Boolean(ledger && ledger.rows.length > 0), to: "/merchant/ledger" },
    { id: "claim", label: "5. File Voice Claim", done: claims.length > 0, to: "/merchant/claims" },
    { id: "decide", label: "6. Insurer Decides", done: claims.some((c) => c.status.startsWith("insurer_")), to: "/insurer" },
    { id: "verify", label: "7. Verify Audit Chain", done: Boolean(auditVerify?.valid), to: "/console/governance" },
  ];

  return (
    <ZeraContext.Provider
      value={{
        lang,
        setLang,
        role,
        token,
        switchRole,
        health,
        passport,
        offerBundle,
        seasonPreview,
        setSeasonPreview,
        consents,
        policy,
        topups,
        ledger,
        activity,
        settlements,
        samples,
        claims,
        tickets,
        latestRestart,
        backupPayments,
        notifications,
        audit,
        auditVerify,
        pilot,
        publicRules,
        toasts,
        dismissToast,
        pushToast,
        busy,
        error,
        clearError: () => setError(null),
        demoSteps,
        seedDemo,
        resetDemo,
        clearMerchantLocal,
        onboard,
        updateBand,
        saveUpi,
        toggleConsent,
        dismissOffer,
        optIn,
        cancelPolicy,
        buyTopUp,
        simulateDeduction,
        setPause,
        transcribeAudio,
        draftClaim,
        submitClaim,
        replyClaim,
        triggerRestart,
        simulateBackupPayment,
        markAllRead,
        refreshMerchant,
        runAuditVerify,
      }}
    >
      {children}
    </ZeraContext.Provider>
  );
}

export function useZera() {
  const ctx = useContext(ZeraContext);
  if (!ctx) throw new Error("useZera must be used within ZeraProvider");
  return ctx;
}
