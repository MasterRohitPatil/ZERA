import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api";
import type {
  ActivityBand,
  AuditRow,
  ClaimDraft,
  ClaimRecord,
  ClaimSubmitResult,
  ConsentState,
  HealthInfo,
  Lang,
  OfferBundle,
  Passport,
  PilotData,
  Policy,
  PublicRules,
  RestartTicket,
  SettlementSeries,
  StockBand,
} from "../types";

interface OnboardPayload {
  shop_name: string;
  owner_name: string;
  language: "hi" | "mr" | "en";
  shop_age_months: number;
  stock_band: StockBand;
  device_id: string;
}

interface ZeraContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  health: HealthInfo | null;
  passport: Passport | null;
  offerBundle: OfferBundle | null;
  consents: ConsentState;
  policy: Policy | null;
  activity: ActivityBand | null;
  settlements: SettlementSeries | null;
  samples: Record<string, string>;
  claims: ClaimRecord[];
  tickets: RestartTicket[];
  latestRestart: RestartTicket | null;
  audit: AuditRow[];
  pilot: PilotData | null;
  publicRules: PublicRules | null;
  busy: boolean;
  error: string | null;
  clearError: () => void;
  seedDemo: () => Promise<Passport | undefined>;
  resetDemo: () => Promise<Passport | undefined>;
  clearMerchantLocal: () => void;
  onboard: (data: OnboardPayload) => Promise<Passport | undefined>;
  updateBand: (band: StockBand) => Promise<void>;
  toggleConsent: (kind: "policy_terms" | "settlement_data", granted: boolean) => Promise<void>;
  dismissOffer: () => Promise<void>;
  optIn: (totalPremium: number) => Promise<Policy | undefined>;
  cancelPolicy: () => Promise<void>;
  transcribeAudio: (blob: Blob, language: string) => Promise<string>;
  draftClaim: (transcript: string) => Promise<ClaimDraft>;
  submitClaim: (fnol: ClaimDraft["fnol"]) => Promise<ClaimSubmitResult>;
  triggerRestart: () => Promise<RestartTicket | undefined>;
}

const ZeraContext = createContext<ZeraContextValue | null>(null);

export function ZeraProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [passport, setPassport] = useState<Passport | null>(null);
  const [offerBundle, setOfferBundle] = useState<OfferBundle | null>(null);
  const [consents, setConsents] = useState<ConsentState>({ policy_terms: false, settlement_data: false });
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [activity, setActivity] = useState<ActivityBand | null>(null);
  const [settlements, setSettlements] = useState<SettlementSeries | null>(null);
  const [samples, setSamples] = useState<Record<string, string>>({});
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [tickets, setTickets] = useState<RestartTicket[]>([]);
  const [latestRestart, setLatestRestart] = useState<RestartTicket | null>(null);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [pilot, setPilot] = useState<PilotData | null>(null);
  const [publicRules, setPublicRules] = useState<PublicRules | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncMerchant = useCallback(async (mid: string) => {
    const [p, off, con, pol, act, setts, clm, tkt, aud] = await Promise.all([
      api.getPassport(mid),
      api.getOffer(mid),
      api.getConsents(mid),
      api.getPolicy(mid),
      api.getActivity(mid),
      api.getSettlements(mid),
      api.getClaims(mid),
      api.getTickets(mid),
      api.getAudit(mid),
    ]);
    setPassport(p);
    setOfferBundle(off);
    setConsents(con);
    setPolicy(pol);
    setActivity(act);
    setSettlements(setts);
    setClaims(clm);
    setTickets(tkt);
    setAudit(aud);
  }, []);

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
      setError(e instanceof Error ? e.message : "Action failed");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  const seedDemo = async () =>
    runAction(async () => {
      const p = await api.seedDemo();
      setLatestRestart(null);
      await syncMerchant(p.merchant_id);
      return p;
    });

  const resetDemo = async () =>
    runAction(async () => {
      const p = await api.resetDemo();
      setLatestRestart(null);
      await syncMerchant(p.merchant_id);
      return p;
    });

  const clearMerchantLocal = () => {
    setPassport(null);
    setOfferBundle(null);
    setConsents({ policy_terms: false, settlement_data: false });
    setPolicy(null);
    setActivity(null);
    setSettlements(null);
    setClaims([]);
    setTickets([]);
    setLatestRestart(null);
    setAudit([]);
    setError(null);
  };

  const onboard = async (data: OnboardPayload) =>
    runAction(async () => {
      const p = await api.onboard(data);
      setLatestRestart(null);
      await syncMerchant(p.merchant_id);
      return p;
    });

  const updateBand = async (band: StockBand) => {
    if (!passport) return;
    await runAction(async () => {
      await api.updatePassport(passport.merchant_id, { stock_band: band });
      await syncMerchant(passport.merchant_id);
    });
  };

  const toggleConsent = async (kind: "policy_terms" | "settlement_data", granted: boolean) => {
    if (!passport) return;
    await runAction(async () => {
      await api.setConsent(passport.merchant_id, kind, granted);
      await syncMerchant(passport.merchant_id);
    });
  };

  const dismissOffer = async () => {
    if (!passport) return;
    await runAction(async () => {
      await api.dismissOffer(passport.merchant_id);
      await syncMerchant(passport.merchant_id);
    });
  };

  const optIn = async (totalPremium: number) => {
    if (!passport) return undefined;
    return runAction(async () => {
      const pol = await api.optIn(passport.merchant_id, totalPremium);
      await syncMerchant(passport.merchant_id);
      return pol;
    });
  };

  const cancelPolicy = async () => {
    if (!passport) return;
    await runAction(async () => {
      await api.cancelPolicy(passport.merchant_id);
      await syncMerchant(passport.merchant_id);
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
    return res;
  };

  const triggerRestart = async () => {
    if (!passport) return undefined;
    return runAction(async () => {
      const tkt = await api.startRestart(passport.merchant_id);
      setLatestRestart(tkt);
      await syncMerchant(passport.merchant_id);
      return tkt;
    });
  };

  return (
    <ZeraContext.Provider
      value={{
        lang,
        setLang,
        health,
        passport,
        offerBundle,
        consents,
        policy,
        activity,
        settlements,
        samples,
        claims,
        tickets,
        latestRestart,
        audit,
        pilot,
        publicRules,
        busy,
        error,
        clearError: () => setError(null),
        seedDemo,
        resetDemo,
        clearMerchantLocal,
        onboard,
        updateBand,
        toggleConsent,
        dismissOffer,
        optIn,
        cancelPolicy,
        transcribeAudio,
        draftClaim,
        submitClaim,
        triggerRestart,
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
