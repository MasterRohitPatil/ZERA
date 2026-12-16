import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  FlaskConical,
  Mic,
  QrCode,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";

export function OverviewPage() {
  const navigate = useNavigate();
  const { lang, passport, policy, claims, tickets, health, busy, seedDemo, clearMerchantLocal } = useZera();
  const t = COPY[lang];
  const isLive = health?.ai_mode === "live" && health?.live_key_present;

  const stages = [
    {
      step: "01",
      title: "Dukaan Restart Passport",
      desc: "Merchant confirms shop name, rough stock band (Low/Mid/High), and Paytm Soundbox ID to mint a dated, versioned Passport.",
      to: "/merchant/passport",
      icon: BadgeCheck,
      status: passport ? `Ready · v${passport.version}` : "Start Onboarding",
      active: Boolean(passport),
    },
    {
      step: "02",
      title: "Explicit Cover & DPDP Consent",
      desc: "Daily ₹10–₹30 equivalent shown alongside full 365-day total (₹7,300). Two separate unticked consents; 1-tap cancel anytime.",
      to: "/merchant/cover",
      icon: Shield,
      status: policy ? "Policy Active" : "Review Offer",
      active: Boolean(policy),
    },
    {
      step: "03",
      title: "Multilingual Voice FNOL",
      desc: "Speak a loss in Hindi, Marathi, or English. Passport pre-fills shop & device facts; AI extracts structured FNOL—never sets price or decides claims.",
      to: "/merchant/claims",
      icon: Mic,
      status: claims.length > 0 ? `${claims.length} Claim(s) Filed` : "Open Studio",
      active: claims.length > 0,
    },
    {
      step: "04",
      title: "Backup QR & Shop Restart",
      desc: "If a Soundbox is stolen or damaged, Zera shows a counter Backup UPI QR immediately and opens a 2–5 working day replacement ticket.",
      to: "/merchant/restart",
      icon: QrCode,
      status: tickets.length > 0 ? "Restart Active" : "View Counter QR",
      active: tickets.length > 0,
    },
  ];

  const metrics = [
    {
      label: "Paytm Subscription Beachhead",
      value: "1.64 Cr",
      sub: "Of 5.2 Cr registered merchants (Q2 FY27 release, 30 Sep 2026)",
      to: "/console/economics",
    },
    {
      label: "Transparent Upfront Cover",
      value: "₹20/day",
      sub: "₹7,300 total for 365 days · Midpoint of ₹10–₹30/day stock bands",
      to: "/merchant/cover",
    },
    {
      label: "Scale Break-Even",
      value: "54,795",
      sub: "Active policies at 10% IRDAI intermediary yield (₹4.00 Cr opex)",
      to: "/console/economics",
    },
    {
      label: "Synthetic X-Factor Benchmark",
      value: "78s / 4m",
      sub: "Voice FNOL completion vs 290s basic · Backup QR in 4 min vs 36h",
      to: "/console/pilot",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#071A33] via-[#0B284C] to-[#0F4C5C] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-300">
          <span className="rounded-full bg-white/10 px-3 py-1">Team AIMLess · Paytm Hackathon</span>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-300">
            {isLive ? "Live Groq Whisper + GPT-OSS" : "Keyless Demo Mode"}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1">IRDAI & DPDP Guardrails</span>
        </div>

        <div className="mt-4 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 space-y-3">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Zera: <span className="text-sky-300">{t.tagline}</span>
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
              Kirana and small retail merchants earn daily yet business insurance is sold as one large annual cheque.
              And when a Soundbox is stolen, digital payments stop on the very day the shop needs cashflow most. Zera
              pairs transparent settlement-linked cover with a dated <b>Dukaan Restart Passport</b> and instant{" "}
              <b>Backup UPI QR</b> continuity.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const p = await seedDemo();
                  if (p) navigate("/merchant");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyanbrand px-5 py-3 text-sm font-extrabold text-[#071A33] shadow-sm hover:bg-sky-400 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                Launch Sharma Kirana Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  clearMerchantLocal();
                  navigate("/merchant/passport");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15"
              >
                <Store className="h-4 w-4" />
                Register New Shop
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-sky-200">
                <ShieldCheck className="h-4 w-4" />
                Enforced Safety Invariants
              </div>
              <ul className="space-y-1.5 text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Never a silent deduction — exact annual total confirmed before opt-in.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  AI only transcribes & structures FNOL — never prices or decides claims.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Insurer alone approves claims; no promise of instant payout.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Stage Interactive Merchant Journey */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
            End-to-End Merchant Journey (Multi-Page App)
          </h3>
          <Link to="/merchant" className="text-xs font-bold text-navy hover:underline">
            Open Merchant Home →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stages.map((st) => {
            const Icon = st.icon;
            return (
              <Link
                key={st.step}
                to={st.to}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyanbrand hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-navy group-hover:bg-sky-50">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        st.active ? "bg-teal-50 text-emeraldbrand" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {st.status}
                    </span>
                  </div>
                  <div className="mt-4 text-[11px] font-bold text-cyanbrand">STEP {st.step}</div>
                  <h4 className="mt-0.5 text-base font-bold text-slate-900">{st.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{st.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy group-hover:text-cyanbrand">
                  Open Page <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Market & Console Highlights */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
            Market, Unit Economics & Pilot Console
          </h3>
          <div className="flex gap-3 text-xs font-bold text-navy">
            <Link to="/console/economics" className="inline-flex items-center gap-1 hover:underline">
              <BarChart3 className="h-3.5 w-3.5" /> Unit Economics
            </Link>
            <Link to="/console/pilot" className="inline-flex items-center gap-1 hover:underline">
              <FlaskConical className="h-3.5 w-3.5" /> 45-Day Pilot
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((m) => (
            <Link
              key={m.label}
              to={m.to}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-navy"
            >
              <div className="text-xs font-semibold text-slate-500">{m.label}</div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-navy">{m.value}</div>
              <div className="mt-1.5 text-xs text-slate-600">{m.sub}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
