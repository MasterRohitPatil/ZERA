import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { BadgeCheck, CheckCircle2, PlusCircle, RefreshCw, ShieldCheck, Store } from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";
import type { StockBand } from "../types";

export function PassportPage() {
  const navigate = useNavigate();
  const { lang, passport, busy, onboard, updateBand, seedDemo } = useZera();
  const [creatingNew, setCreatingNew] = useState(false);

  const [shopName, setShopName] = useState("Patel Kirana Store");
  const [ownerName, setOwnerName] = useState("Suresh Patel");
  const [merchantLang, setMerchantLang] = useState<"hi" | "mr" | "en">("hi");
  const [ageMonths, setAgeMonths] = useState(18);
  const [band, setBand] = useState<StockBand>("mid");
  const [deviceId, setDeviceId] = useState("SB-IND-88210");
  const t = COPY[lang];

  const showForm = !passport || creatingNew;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Credential OR Registration Form */}
      <div className="lg:col-span-7 space-y-4">
        {showForm ? (
          <form
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await onboard({
                shop_name: shopName,
                owner_name: ownerName,
                language: merchantLang,
                shop_age_months: ageMonths,
                stock_band: band,
                device_id: deviceId,
              });
              if (res) setCreatingNew(false);
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-navy">Mint a Dukaan Restart Passport</h2>
                <p className="text-xs text-slate-500">
                  Eligibility guardrail: shop must be at least 3 months old with a linked Paytm device.
                </p>
              </div>
              <div className="flex gap-2">
                {passport && (
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Back to Active Passport
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await seedDemo();
                    setCreatingNew(false);
                  }}
                  className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-navy hover:bg-sky-100"
                >
                  Use Demo Kirana
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                Shop Name
                <input
                  required
                  minLength={2}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-cyanbrand focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Owner Name
                <input
                  required
                  minLength={2}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-slate-700">
                Shop Age (months)
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={ageMonths}
                  onChange={(e) => setAgeMonths(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums focus:border-cyanbrand focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Language
                <select
                  value={merchantLang}
                  onChange={(e) => setMerchantLang(e.target.value as "hi" | "mr" | "en")}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-cyanbrand focus:outline-none"
                >
                  <option value="hi">Hindi (हिंदी)</option>
                  <option value="mr">Marathi (मराठी)</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Paytm Soundbox ID
                <input
                  required
                  minLength={4}
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">Rough Stock Band</span>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {(["low", "mid", "high"] as StockBand[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBand(b)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      band === b
                        ? "border-navy bg-navy text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs font-extrabold uppercase">{b} Band</div>
                    <div className="mt-1 text-sm font-bold">
                      {b === "low" ? "₹10/day · ₹50k cover" : b === "mid" ? "₹20/day · ₹1.5L cover" : "₹30/day · ₹4L cover"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Store className="h-4 w-4" />
              Create Versioned Dukaan Passport
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Digital Passport Credential */}
            <div className="rounded-3xl border-2 border-navy bg-gradient-to-br from-[#071A33] via-[#0B284C] to-[#113D63] p-6 text-white shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Dukaan Restart Passport · Version {passport.version}
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold">{passport.shop_name}</h2>
                  <p className="text-sm text-slate-300">Merchant Owner: {passport.owner_name}</p>
                </div>
                <div className="rounded-2xl bg-white p-2.5 shadow-sm">
                  <QRCodeSVG
                    value={`zera://passport/${passport.merchant_id}/v${passport.version}`}
                    size={84}
                    level="M"
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-white/10 p-4 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-slate-300">Merchant ID</div>
                  <div className="mt-1 font-mono font-bold text-white">{passport.merchant_id}</div>
                </div>
                <div>
                  <div className="text-slate-300">Stock Band</div>
                  <div className="mt-1 font-extrabold uppercase text-sky-300">{passport.stock_band}</div>
                </div>
                <div>
                  <div className="text-slate-300">Paytm Soundbox</div>
                  <div className="mt-1 font-mono font-bold text-white">{passport.device_id}</div>
                </div>
                <div>
                  <div className="text-slate-300">Issued Date</div>
                  <div className="mt-1 font-mono text-white">{passport.created_at.slice(0, 10)}</div>
                </div>
              </div>

              {passport.seal_hash && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 px-3.5 py-2.5 text-[11px]">
                  <span className="font-mono text-sky-200">
                    SHA-256 Seal: <b className="text-white">{passport.seal_hash.slice(0, 16)}…</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate("/merchant/certificate")}
                    className="rounded-lg bg-white/15 px-3 py-1 font-bold text-white hover:bg-white/25"
                  >
                    Print / Save Certificate PDF →
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-600">
                Want to test registering a brand-new merchant or test the 3-month eligibility rule?
              </div>
              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-navy hover:bg-slate-100"
              >
                <PlusCircle className="h-4 w-4" />
                Register Another Shop
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Stock Band Updater & Pre-fill Checklist */}
      <div className="lg:col-span-5 space-y-4">
        {passport && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-navy">Update Rough Stock Band</h3>
                <p className="text-xs text-slate-500">
                  Current: {t.bandLabels[passport.stock_band]} · Updating creates v{passport.version + 1}
                </p>
              </div>
              <RefreshCw className="h-4 w-4 text-slate-400" />
            </div>

            <div className="space-y-2">
              {(["low", "mid", "high"] as StockBand[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  disabled={busy || passport.stock_band === b}
                  onClick={() => void updateBand(b)}
                  className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left text-xs transition ${
                    passport.stock_band === b
                      ? "border-emeraldbrand bg-teal-50 text-emeraldbrand font-bold"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <div className="uppercase font-extrabold">{b} Stock Band</div>
                    <div className="text-[11px] opacity-80">{t.bandLabels[b]}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-bold">{b === "low" ? "₹10/d" : b === "mid" ? "₹20/d" : "₹30/d"}</div>
                    <div className="text-[11px]">
                      {b === "low" ? "₹50,000" : b === "mid" ? "₹1,50,000" : "₹4,00,000"} cover
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate("/merchant/cover")}
              className="min-h-[48px] w-full rounded-xl bg-cyanbrand px-4 py-3 text-sm font-bold text-[#071A33] hover:bg-sky-400"
            >
              Continue to Cover & Consent →
            </button>
          </div>
        )}

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy">
            <BadgeCheck className="h-4 w-4 text-emeraldbrand" />
            Why the Passport Is Our X-Factor
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            In a crisis, small merchants abandon lengthy claim forms. During onboarding, the dated Passport locks the
            merchant’s shop identity, declared stock band, and Paytm device serial so a short voice report immediately
            produces an insurer-ready FNOL.
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" /> Shop name & owner identity
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" /> Versioned stock band & sum insured
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" /> Paytm Soundbox ID for instant swap tickets
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
