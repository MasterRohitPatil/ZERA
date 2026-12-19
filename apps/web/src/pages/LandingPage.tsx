import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Building2, CheckCircle2, FileText, Mic, QrCode, RotateCcw, ShieldCheck, Store } from "lucide-react";
import { useZera } from "../context/ZeraContext";
import type { Lang, Role } from "../types";

export function LandingPage() {
  const navigate = useNavigate();
  const { lang, setLang, busy, enterDemoAccount, resetDemo } = useZera();

  async function openDemo(target: Role, path: string) {
    const ok = await enterDemoAccount(target);
    if (ok) navigate(path);
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] page-enter">
      {/* Top Bar — Clean & Calm */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FAF9F6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B4332] text-white">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <span className="text-base font-extrabold tracking-tight text-[#1C1917]">Zera</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
            <a href="#how-it-works" className="hover:text-[#1B4332] transition-colors">How it works</a>
            <a href="#promises" className="hover:text-[#1B4332] transition-colors">Our promises</a>
            <a href="#demo-accounts" className="hover:text-[#1B4332] transition-colors">Demo accounts</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden rounded-lg border border-stone-200 bg-white p-0.5 sm:flex">
              {([["en", "EN"], ["hi", "हिं"], ["mr", "मर"]] as [Lang, string][]).map(([code, lbl]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    lang === code ? "bg-[#1B4332] text-white" : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <Link
              to="/login"
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-stone-100"
            >
              Sign in
            </Link>
            <Link
              to="/login?mode=register"
              className="rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143326]"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Editorial, Zero Gradients */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#ECF4EF] px-3 py-1 text-xs font-semibold text-[#1B4332]">
              Simple business cover for small shops
            </div>
            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#1C1917] sm:text-5xl">
              Not just cover for the loss, but a way to restart the shop.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-stone-600">
              Small kirana shops earn daily, not in one big annual payment. Zera offers voluntary, settlement-linked
              cover with the full annual cost shown up front—and when a Soundbox is stolen or damaged, your backup UPI
              QR keeps counter payments running the same day.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login?mode=register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#143326]"
              >
                Protect your shop <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo-accounts"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F5F3EE]"
              >
                Try demo accounts
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Typical shop plan (example)
              </div>
              <div className="flex items-baseline justify-between border-b border-stone-100 pb-4">
                <div>
                  <div className="text-3xl font-extrabold tabular-nums text-[#1B4332]">₹20/day</div>
                  <div className="text-xs text-stone-500">equivalent across 365 days</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold tabular-nums text-[#1C1917]">₹7,300/yr</div>
                  <div className="text-xs text-stone-500">total disclosed upfront</div>
                </div>
              </div>
              <ul className="space-y-2.5 text-sm text-stone-700">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>₹1,50,000 cover for fire, theft &amp; stock damage</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>Report a loss by voice in Hindi, Marathi, or English</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>Backup UPI QR when a Soundbox is stolen</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>Pause on closed days · Cancel in one tap</span>
                </li>
              </ul>
              <p className="rounded-lg bg-[#F5F3EE] p-3 text-[11px] text-stone-600">
                Cover and claims are decided by the licensed insurer alone. No promise of instant payout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">How Zera works in 3 simple steps</h2>
            <p className="mt-2 text-sm text-stone-600">
              Built for shopkeepers who have never bought business insurance before.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                icon: FileText,
                title: "Create your Dukaan Passport",
                desc: "Confirm your shop name, rough stock band, and Soundbox ID once. This dated record saves paperwork later.",
              },
              {
                num: "02",
                icon: Mic,
                title: "Opt in clearly & speak if loss hits",
                desc: "See the exact daily and full-year price before ticking consent. If something happens, just speak in your own language.",
              },
              {
                num: "03",
                icon: QrCode,
                title: "Keep taking payments on Day 0",
                desc: "If your Soundbox is stolen or damaged, show your Backup UPI QR immediately while a replacement is dispatched.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EF] text-[#1B4332]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-stone-400">{item.num}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#1C1917]">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-stone-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plain-English Promises */}
      <section id="promises" className="border-t border-stone-200 bg-[#FAF9F6] py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">Built on plain-English trust</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["No silent deductions", "Both daily equivalent and total annual price are confirmed before activation."],
              ["Separate DPDP consent", "Settlement-data usage is optional and can be withdrawn or exported anytime."],
              ["AI never decides claims", "AI only transcribes and structures forms; the licensed insurer decides every claim."],
              ["₹0 claims float", "Paytm distributes only via an IRDAI-authorised route (to be confirmed by counsel)."],
            ].map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-1.5">
                <h3 className="text-sm font-bold text-[#1B4332]">{title}</h3>
                <p className="text-xs leading-relaxed text-stone-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Demo Accounts Section at the VERY BOTTOM */}
      <section id="demo-accounts" className="border-t border-stone-200 bg-[#F5F3EE] py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Sandbox / Evaluation</div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C1917]">Interactive Demo Accounts</h2>
              <p className="mt-1.5 max-w-xl text-sm text-stone-600">
                Reviewing Zera? Explore the complete application with a pre-loaded sandbox account—no signup needed.
                All data in demo accounts is synthetic.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void resetDemo()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
            </button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EF] text-[#1B4332]">
                  <Store className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1C1917]">Shopkeeper Account</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Sharma Kirana &amp; General Store · Pre-loaded with 30-day synthetic QR history. Test cover, ledger,
                  voice claims, and Backup QR.
                </p>
                <div className="mt-3 rounded-lg bg-[#FAF9F6] px-3 py-2 font-mono text-[11px] text-stone-600">
                  Phone: +91 9823040821
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void openDemo("merchant", "/app")}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#143326]"
              >
                Open Merchant Demo <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1C1917]">Licensed Insurer Desk</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Review submitted FNOL claims, inspect SHA-256 Passport seals, ask for more info, approve, or decline
                  with reasons.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void openDemo("insurer", "/insurer")}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-stone-100"
              >
                Open Insurer Demo <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-800">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1C1917]">Paytm Ops &amp; Economics</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Portfolio dashboard (₹0 claims float), interactive 3-year P&amp;L model, 45-day pilot testbench, and
                  hash-chain audit verifier.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void openDemo("ops", "/console/portfolio")}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-stone-100"
              >
                Open Ops Demo <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-white px-5 py-6 text-center text-xs text-stone-500">
        Team AIMLess (Rohit Patil &amp; Riya Chaurasiya) · Zera is a distribution interface. Cover, pricing, and claims
        are decided by the licensed insurer (mock). IRDAI intermediary route to be confirmed by counsel.
      </footer>
    </div>
  );
}
