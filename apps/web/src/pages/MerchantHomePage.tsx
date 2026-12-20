import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Lock,
  Mic,
  QrCode,
  Shield,
  ShieldAlert,
  Sparkles,
  Store,
  Volume2,
} from "lucide-react";
import { useZera } from "../context/ZeraContext";

export function MerchantHomePage() {
  const { passport, policy, activity, settlements, offerBundle, busy, seedDemo } = useZera();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!passport) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECF4EF] text-navy">
          <Store className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-navy">No Shop Loaded Yet</h2>
        <p className="mt-2 text-sm text-stone-600">
          Load our pre-seeded tier-2 kirana merchant (<b>Sharma Kirana & General Store</b>) or register your own shop
          to inspect the Paytm Merchant Home, daily QR ledger, and Dukaan Kavach cover.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void seedDemo()}
            className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-cyanbrand" />
            Load Sharma Kirana & General Store
          </button>
          <Link
            to="/app/passport"
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-800 hover:bg-stone-50"
          >
            Create Custom Dukaan Passport →
          </Link>
        </div>
      </div>
    );
  }

  const days = settlements?.days ?? [];
  const maxAmt = days.length > 0 ? Math.max(...days.map((d) => d.amount_inr)) : 1;
  const avgAmt =
    days.length > 0 ? Math.round(days.reduce((sum, d) => sum + d.amount_inr, 0) / days.length) : 0;
  const activeHover = hoverIdx !== null && days[hoverIdx] ? days[hoverIdx] : null;

  return (
    <div className="space-y-6">
      {/* Top 3 Merchant Status Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Soundbox & QR Rail</span>
            <Volume2 className="h-4 w-4 text-cyanbrand" />
          </div>
          <div className="mt-2 font-mono text-xl font-extrabold text-navy">{passport.device_id}</div>
          <div className="mt-1 text-xs text-stone-600">
            {passport.shop_name} · Passport <span className="font-bold">v{passport.version}</span>
          </div>
          <Link
            to="/app/restart"
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-cyanbrand hover:underline"
          >
            View Backup Counter QR <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Dukaan Kavach Cover</span>
            {policy ? (
              <Shield className="h-4 w-4 text-emeraldbrand" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-amberbrand" />
            )}
          </div>
          {policy ? (
            <>
              <div className="mt-2 text-xl font-extrabold tabular-nums text-emeraldbrand">
                Active · ₹{policy.sum_insured_inr.toLocaleString("en-IN")}
              </div>
              <div className="mt-1 text-xs text-stone-600">
                ₹{policy.daily_amount_inr}/day equiv (₹{policy.total_premium_inr.toLocaleString("en-IN")}/yr)
              </div>
              <Link
                to="/app/cover"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emeraldbrand hover:underline"
              >
                Manage Policy & Consents <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <div className="mt-2 text-xl font-extrabold text-amberbrand">Not Active</div>
              <div className="mt-1 text-xs text-stone-600">
                Voluntary offer: ₹{offerBundle?.offer.daily_amount_inr ?? 20}/day (₹
                {(offerBundle?.offer.total_premium_inr ?? 7300).toLocaleString("en-IN")}/yr)
              </div>
              <Link
                to="/app/cover"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy hover:underline"
              >
                Review Cover & Consent <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Consented Activity Band</span>
            <BadgeCheck className="h-4 w-4 text-navy" />
          </div>
          {activity?.band ? (
            <>
              <div className="mt-2 text-xl font-extrabold uppercase text-navy">
                {activity.band} · ₹{activity.avg_daily_settlement_inr?.toLocaleString("en-IN")}/day
              </div>
              <div className="mt-1 text-xs text-stone-600">
                Based on {activity.days_used} days synthetic QR history · Never alters pricing
              </div>
              <Link
                to="/app/cover"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-stone-600 hover:underline"
              >
                Manage DPDP Data Consent <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <div className="mt-2 text-xl font-extrabold text-stone-700">Locked (DPDP)</div>
              <div className="mt-1 text-xs text-stone-600">
                Settlement data stays locked until the merchant grants explicit optional consent.
              </div>
              <Link
                to="/app/cover"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy hover:underline"
              >
                Grant Optional Consent <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Consent-Gated 30-Day QR Settlement Bar Chart */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-navy">Daily QR Settlement Signal (Synthetic)</h2>
            <p className="text-xs text-stone-500">
              AI summarises consented UPI settlement patterns into a rough activity band for seasonal nudges only.
            </p>
          </div>
          {settlements?.consented && (
            <div className="rounded-xl bg-stone-50 px-3 py-1.5 text-xs font-semibold tabular-nums text-navy border border-stone-200">
              {activeHover
                ? `${activeHover.date}: ₹${activeHover.amount_inr.toLocaleString("en-IN")} (${activeHover.txn_count} txns)`
                : `${days.length}-day avg: ₹${avgAmt.toLocaleString("en-IN")}/day`}
            </div>
          )}
        </div>

        {settlements?.consented && days.length > 0 ? (
          <div className="mt-5">
            <svg viewBox="0 0 840 210" className="w-full h-52 overflow-visible" role="img" aria-label="Daily QR settlements chart">
              {/* Average reference line */}
              {(() => {
                const avgY = 175 - (avgAmt / maxAmt) * 145;
                return (
                  <line
                    x1="0"
                    y1={avgY}
                    x2="840"
                    y2={avgY}
                    stroke="#1B4332"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                );
              })()}

              {/* Bars */}
              {days.map((d, i) => {
                const slot = 840 / days.length;
                const barW = Math.max(8, slot - 6);
                const h = Math.max(6, (d.amount_inr / maxAmt) * 145);
                const x = i * slot + 3;
                const y = 175 - h;
                const isHi = hoverIdx === i;
                return (
                  <g
                    key={d.date}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="4"
                      fill={isHi ? "#2D6A4F" : "#1B4332"}
                      opacity={isHi ? 1 : 0.85}
                    />
                    {(i === 0 || i === Math.floor(days.length / 2) || i === days.length - 1) && (
                      <text x={x} y="196" fontSize="10" fill="#64748B">
                        {d.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-200 text-stone-700">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-stone-900">DPDP Privacy Shield Active</div>
                <p className="mt-0.5 text-xs text-stone-600">
                  Daily settlement analytics are locked until the merchant ticks the optional{" "}
                  <b>DPDP Settlement-Data Consent</b> on the Cover & Consent page. Withdrawing consent locks this
                  immediately.
                </p>
              </div>
            </div>
            <Link
              to="/app/cover"
              className="shrink-0 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
            >
              Open Consent Controls →
            </Link>
          </div>
        )}
      </section>

      {/* Primary Merchant Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          to="/app/claims"
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-cyanbrand"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EF] text-navy">
            <Mic className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">Report Loss by Voice</h3>
          <p className="mt-1 text-xs text-stone-600">
            Speak in Hindi, Marathi, or English. Your Dukaan Passport pre-fills the claim form automatically.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy group-hover:text-cyanbrand">
            Open Voice Claim Studio <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/app/restart"
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-emeraldbrand"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EF] text-emeraldbrand">
            <QrCode className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">Open Counter Backup QR</h3>
          <p className="mt-1 text-xs text-stone-600">
            Soundbox stolen or damaged? Display your Backup UPI QR immediately and track replacement dispatch.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emeraldbrand">
            Go to Shop Restart <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/app/passport"
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-navy"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-navy">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">Manage Dukaan Passport</h3>
          <p className="mt-1 text-xs text-stone-600">
            Inspect your dated Passport credential, update stock band (creates v2), or register a new shop.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy">
            View Passport <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>
      {/* Linear Demo Flow Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-xs">
        <span className="text-stone-600">
          Step <b>1 of 6</b> · Merchant overview &amp; DPDP-gated QR settlement history.
        </span>
        <Link
          to="/app/passport"
          className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
        >
          Next: 2. Dukaan Passport →
        </Link>
      </div>
    </div>
  );
}
