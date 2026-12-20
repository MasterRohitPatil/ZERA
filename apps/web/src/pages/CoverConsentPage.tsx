import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, EyeOff, Flame, Shield, ShieldAlert, Sparkles, XCircle } from "lucide-react";
import { useZera } from "../context/ZeraContext";

export function CoverConsentPage() {
  const navigate = useNavigate();
  const {
    passport,
    offerBundle,
    seasonPreview,
    setSeasonPreview,
    consents,
    policy,
    topups,
    activity,
    publicRules,
    busy,
    seedDemo,
    toggleConsent,
    dismissOffer,
    resetOfferNudges,
    optIn,
    cancelPolicy,
    buyTopUp,
  } = useZera();

  if (!passport || !offerBundle) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-amberbrand" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Create or Load a Dukaan Passport First</h2>
        <p className="mt-1.5 text-sm text-stone-600">
          Offer pricing and total premium disclosure depend on your Passport’s declared stock band.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void seedDemo()}
            className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-stone-800"
          >
            <Sparkles className="h-4 w-4 text-cyanbrand" />
            Load Demo Kirana
          </button>
          <Link
            to="/app/passport"
            className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 hover:bg-stone-50"
          >
            Go to Passport →
          </Link>
        </div>
      </div>
    );
  }

  const { offer, nudge, suppression } = offerBundle;
  const bands = (["low", "mid", "high"] as const).map((b) => ({
    band: b,
    daily: publicRules?.product.settlement_linked_daily_inr[b] ?? (b === "low" ? 10 : b === "mid" ? 20 : 30),
    sum: publicRules?.product.sum_insured_inr[b] ?? (b === "low" ? 50000 : b === "mid" ? 150000 : 400000),
  }));

  return (
    <div className="space-y-6">
      {/* 3-Tier Insurer-Fixed Plan Strip */}
      <div className="grid gap-3 md:grid-cols-3">
        {bands.map((item) => {
          const isCurrent = item.band === offer.stock_band;
          return (
            <div
              key={item.band}
              className={`rounded-2xl border p-4 transition ${
                isCurrent ? "border-2 border-navy bg-white shadow-sm" : "border-stone-200 bg-white/70 opacity-75"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                  {item.band} Stock Plan
                </span>
                {isCurrent && (
                  <span className="rounded-full bg-navy px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Your Passport Band
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-extrabold text-navy">₹{item.daily}/day</span>
                <span className="text-xs font-semibold text-stone-500">
                  (₹{(item.daily * offer.cover_period_days).toLocaleString("en-IN")} / {offer.cover_period_days} days)
                </span>
              </div>
              <div className="mt-1 text-xs font-bold text-emeraldbrand tabular-nums">
                Sum Insured: ₹{item.sum.toLocaleString("en-IN")}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Offer Breakdown, Exclusions & 2-Strike Suppression */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="rounded-md bg-[#ECF4EF] px-2.5 py-0.5 text-[11px] font-bold text-navy">
                  {offer.insurer}
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-stone-900">{offer.product}</h2>
              </div>
              {policy ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF4EF] px-3 py-1 text-xs font-bold text-emeraldbrand">
                  <CheckCircle2 className="h-4 w-4" /> Active Policy
                </span>
              ) : (
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                  Voluntary Offer
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-stone-50 p-4 text-center tabular-nums">
              <div>
                <div className="text-[11px] font-medium text-stone-500">Daily Equivalent</div>
                <div className="mt-0.5 text-xl font-extrabold text-navy">₹{offer.daily_amount_inr}/day</div>
              </div>
              <div className="border-x border-stone-200">
                <div className="text-[11px] font-medium text-stone-500">Total ({offer.cover_period_days}d)</div>
                <div className="mt-0.5 text-xl font-extrabold text-navy">
                  ₹{offer.total_premium_inr.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-stone-500">Sum Insured</div>
                <div className="mt-0.5 text-xl font-extrabold text-emeraldbrand">
                  ₹{offer.sum_insured_inr.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-2xl bg-[#ECF4EF] p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-emeraldbrand">
                  <Flame className="h-3.5 w-3.5" /> What Is Covered
                </div>
                <ul className="mt-2 space-y-1 text-stone-700">
                  {offer.covers.map((c) => (
                    <li key={c}>• {c.replace(/_/g, " ")}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-amber-50/70 p-3.5">
                <div className="font-bold text-amberbrand">Plain-Language Exclusions</div>
                <ul className="mt-2 space-y-1 text-stone-700">
                  {offer.exclusions.map((e) => (
                    <li key={e}>• {e}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              <div className="space-y-1">
                <div>{offer.notice}</div>
                <div className="text-[11px] text-stone-600 tabular-nums">
                  <b>Standard Base:</b> Bharat Sookshma Udyam Suraksha (BSUS) · <b>GST (18% incl.):</b>{" "}
                  ₹{Math.round(offer.total_premium_inr / 1.18).toLocaleString("en-IN")} base + ₹
                  {(offer.total_premium_inr - Math.round(offer.total_premium_inr / 1.18)).toLocaleString("en-IN")} GST ={" "}
                  <b>₹{offer.total_premium_inr.toLocaleString("en-IN")}</b> · <b>15-day free-look</b> · Pro-rata refund on 1-tap cancel per insurer terms.
                </div>
              </div>
            </div>
          </div>

          {/* Season Preview Switch + 2-Strike Offer Suppression & Seasonal Top-Up */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-stone-500">Season Preview (Demo Switch)</span>
            <div className="flex rounded-lg border border-stone-200 bg-white p-0.5">
              {(["auto", "diwali", "monsoon"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void setSeasonPreview(s)}
                  className={`rounded-md px-2.5 py-1 font-bold capitalize ${
                    seasonPreview === s ? "bg-navy text-white" : "text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {suppression.suppressed ? (
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-100 p-4 text-xs text-stone-700">
              <div className="flex items-start gap-3">
                <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-stone-500" />
                <div>
                  <div className="font-bold text-stone-900">Seasonal Prompts Hidden (Dismissed 2/2 times)</div>
                  <p className="mt-0.5">{suppression.note}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void resetOfferNudges()}
                className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-[#1B4332] hover:bg-stone-50 disabled:opacity-50"
              >
                Undo / Re-enable Seasonal Offers
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 text-amber-900">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amberbrand" />
                  <div>
                    <div className="font-bold">
                      {nudge ? nudge.name : "Proactive Cover Check-in"}
                    </div>
                    <div className="mt-0.5">
                      {nudge
                        ? nudge.message
                        : "Switch Season Preview to Diwali or Monsoon to test seasonal top-ups. Never auto-enrolled."}
                    </div>
                    <div className="mt-1 text-[11px] text-amber-800/80">
                      2-strike anti-spam rule: dismissing twice hides seasonal banners; voluntary base cover stays open.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void dismissOffer()}
                  className="min-h-[36px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  Dismiss Seasonal Offer ({suppression.dismissal_count}/2)
                </button>
              </div>
              {nudge && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3">
                  <div className="tabular-nums text-stone-800">
                    <b>+₹{nudge.extra_sum_insured_inr.toLocaleString("en-IN")}</b> extra stock cover ·{" "}
                    ₹{nudge.daily_amount_inr}/day × {nudge.cover_period_days}d ={" "}
                    <b>₹{nudge.total_premium_inr} total</b>
                  </div>
                  <button
                    type="button"
                    disabled={busy || !policy || !consents.policy_terms}
                    onClick={() => void buyTopUp(nudge.season, nudge.total_premium_inr)}
                    className="rounded-lg bg-navy px-3 py-1.5 font-bold text-white hover:bg-stone-800 disabled:opacity-40"
                  >
                    {policy ? `Add ₹${nudge.total_premium_inr} Top-Up` : "Activate Base First"}
                  </button>
                </div>
              )}
            </div>
          )}

          {topups.length > 0 && (
            <div className="rounded-2xl border border-emeraldbrand/40 bg-[#ECF4EF] p-3.5 text-xs space-y-1.5">
              <div className="font-bold text-emeraldbrand">Active Seasonal Top-Ups ({topups.length})</div>
              {topups.map((t) => (
                <div key={t.id} className="flex justify-between rounded-lg bg-white px-3 py-1.5">
                  <span className="font-semibold text-stone-800">{t.name}</span>
                  <span className="font-bold tabular-nums text-emeraldbrand">
                    +₹{t.extra_sum_insured_inr.toLocaleString("en-IN")} (₹{t.total_premium_inr})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Separate Unticked Consents & Activation */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-navy">
                Separate Voluntary Consents (Never Pre-Ticked)
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                Both toggles start unticked. Policy purchase requires #1; #2 is strictly optional under DPDP.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 p-4 hover:bg-stone-50">
              <input
                type="checkbox"
                checked={consents.policy_terms}
                disabled={busy}
                onChange={(e) => void toggleConsent("policy_terms", e.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-stone-300 text-navy focus:ring-cyanbrand"
              />
              <span className="text-xs leading-relaxed text-stone-800">
                <span className="block text-sm font-bold text-stone-900">
                  1. Policy Terms & Total Premium Consent (Required)
                </span>
                I understand the daily equivalent is ₹{offer.daily_amount_inr}/day and the total{" "}
                {offer.cover_period_days}-day premium is ₹{offer.total_premium_inr.toLocaleString("en-IN")}. Never a
                silent deduction.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 p-4 hover:bg-stone-50">
              <input
                type="checkbox"
                checked={consents.settlement_data}
                disabled={busy}
                onChange={(e) => void toggleConsent("settlement_data", e.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-stone-300 text-navy focus:ring-cyanbrand"
              />
              <span className="text-xs leading-relaxed text-stone-800">
                <span className="block text-sm font-bold text-stone-900">
                  2. DPDP Settlement-Data Consent (Optional)
                </span>
                Allow AI to summarise my QR settlement history into a rough activity band for seasonal nudges. Never
                sets my price or decides claims.
              </span>
            </label>

            {activity && (
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
                {activity.band ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-extrabold uppercase text-emeraldbrand">
                        Consented Activity Band: {activity.band}
                      </span>
                      <div className="mt-0.5 text-stone-700">
                        Avg synthetic daily settlement: ₹{activity.avg_daily_settlement_inr?.toLocaleString("en-IN")} (
                        {activity.days_used} days)
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">{activity.note}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleConsent("settlement_data", false)}
                      className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
                    >
                      Withdraw Data Consent
                    </button>
                  </div>
                ) : (
                  <div className="text-stone-600">
                    Settlement activity band locked: <span className="font-semibold">{activity.reason}</span>
                  </div>
                )}
              </div>
            )}

            {!policy ? (
              <button
                type="button"
                disabled={busy || !consents.policy_terms}
                onClick={() => void optIn(offer.total_premium_inr)}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-navy px-5 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500"
              >
                <Shield className="h-4 w-4" />
                {consents.policy_terms
                  ? `Confirm ₹${offer.total_premium_inr.toLocaleString("en-IN")} Total & Activate Cover`
                  : "Tick Policy Terms Consent Above to Opt In"}
              </button>
            ) : (
              <div className="rounded-2xl border border-emeraldbrand/50 bg-[#ECF4EF] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-emeraldbrand">Policy Active · {policy.id}</div>
                    <div className="text-xs text-stone-700">
                      Valid {policy.start_date} to {policy.end_date} · Cancel anytime with 1 tap
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void cancelPolicy()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4" />
                    1-Tap Cancel
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/app/ledger")}
                  className="min-h-[48px] w-full rounded-xl bg-emeraldbrand px-4 py-3 text-sm font-bold text-white hover:bg-[#143326]"
                >
                  Next: 4. Deduction Ledger →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
