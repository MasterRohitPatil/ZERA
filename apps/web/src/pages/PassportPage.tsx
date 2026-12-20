import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { BadgeCheck, CheckCircle2, Eye, EyeOff, PlusCircle, RefreshCw, ShieldCheck, Store } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";
import type { PassportKyc, StockBand } from "../types";

const SHOP_TYPES = [
  "Kirana & General Store",
  "Medical / Pharmacy",
  "Clothing & Garments",
  "Electronics & Mobile",
  "Hardware & Electricals",
  "Bakery / Sweet Shop",
  "Stationery & Books",
  "Other Small Retail",
];

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function calcMonthsSince(year: number, month: number): number {
  const now = new Date();
  const diff = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  return Math.max(0, diff);
}

function maskPhone(v?: string): string {
  if (!v) return "Not provided";
  const d = v.replace(/\D/g, "");
  return d.length >= 4 ? `XXXXXX${d.slice(-4)}` : "••••";
}

function maskGstin(v?: string): string {
  if (!v) return "Not provided";
  const s = v.trim().toUpperCase();
  return s.length >= 8 ? `${s.slice(0, 4)}•••••••${s.slice(-3)}` : "••••••";
}

function maskPan(v?: string): string {
  if (!v) return "Not provided";
  const s = v.trim().toUpperCase();
  return s.length >= 6 ? `${s.slice(0, 2)}••••${s.slice(-3)}` : "••••••";
}

function maskAadhaar(v?: string): string {
  if (!v) return "Not provided";
  const d = v.replace(/\D/g, "");
  return d.length >= 4 ? `XXXX-XXXX-${d.slice(-4)}` : "XXXX-XXXX-XXXX";
}

export function PassportPage() {
  const navigate = useNavigate();
  const { lang, passport, policy, offerBundle, busy, onboard, updateBand, seedDemo, pushToast } = useZera();
  const [creatingNew, setCreatingNew] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [kycData, setKycData] = useState<PassportKyc | null>(null);
  const [kycLoading, setKycLoading] = useState(false);

  async function toggleRevealKyc() {
    if (!passport) return;
    if (revealed) {
      setRevealed(false);
      return;
    }
    setKycLoading(true);
    try {
      const res = await api.getPassportKyc(passport.merchant_id);
      setKycData(res);
      setRevealed(true);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Unable to reveal personal details");
    } finally {
      setKycLoading(false);
    }
  }

  const curYear = new Date().getFullYear();
  const [shopName, setShopName] = useState("Patel Kirana Store");
  const [ownerName, setOwnerName] = useState("Suresh Patel");
  const [shopType, setShopType] = useState(SHOP_TYPES[0]);
  const [phone, setPhone] = useState("");
  const [estYear, setEstYear] = useState(curYear - 1);
  const [estMonth, setEstMonth] = useState(6);
  const [estDay, setEstDay] = useState("");
  const [gstin, setGstin] = useState("");
  const [panNo, setPanNo] = useState("");
  const [aadhaarNo, setAadhaarNo] = useState("");
  const [merchantLang, setMerchantLang] = useState<"hi" | "mr" | "en">("hi");
  const [band, setBand] = useState<StockBand>("mid");
  const [deviceId, setDeviceId] = useState("SB-IND-88210");
  const t = COPY[lang];

  const computedAgeMonths = calcMonthsSince(estYear, estMonth);
  const showForm = !passport || creatingNew;

  const qrValue = passport
    ? [
        "ZERA DUKAAN PASSPORT",
        `Shop: ${passport.shop_name}`,
        `Type: ${passport.shop_type || "Kirana & General Store"}`,
        `Owner: ${passport.owner_name}`,
        `ID: ${passport.merchant_id}`,
        `Soundbox: ${passport.device_id}`,
        `Stock Band: ${passport.stock_band.toUpperCase()}`,
        `Created: ${passport.created_at.slice(0, 10)}`,
        `Seal: ${(passport.seal_hash || "").slice(0, 16)}`,
      ].join("\n")
    : "";

  const tierDaily = policy?.daily_amount_inr ?? offerBundle?.offer.daily_amount_inr ?? (passport?.stock_band === "low" ? 10 : passport?.stock_band === "high" ? 30 : 20);
  const tierAnnual = policy?.total_premium_inr ?? offerBundle?.offer.total_premium_inr ?? tierDaily * 365;
  const tierCover = policy?.sum_insured_inr ?? offerBundle?.offer.sum_insured_inr ?? (passport?.stock_band === "low" ? 50000 : passport?.stock_band === "high" ? 400000 : 150000);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Credential OR Registration Form */}
      <div className="lg:col-span-7 space-y-4">
        {showForm ? (
          <form
            className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const estStr = `${estYear}-${String(estMonth).padStart(2, "0")}${estDay ? `-${String(estDay).padStart(2, "0")}` : ""}`;
              const res = await onboard({
                shop_name: shopName,
                owner_name: ownerName,
                shop_type: shopType,
                phone,
                gstin,
                pan_no: panNo,
                aadhaar_no: aadhaarNo,
                shop_established: estStr,
                language: merchantLang,
                shop_age_months: computedAgeMonths,
                stock_band: band,
                device_id: deviceId,
              });
              if (res) setCreatingNew(false);
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-navy">Mint a Dukaan Restart Passport</h2>
                <p className="text-xs text-stone-500">
                  Eligibility guardrail: shop must be at least 3 months old with a linked Paytm device.
                </p>
              </div>
              <div className="flex gap-2">
                {passport && (
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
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
                  className="rounded-lg bg-[#ECF4EF] px-3 py-1.5 text-xs font-bold text-navy hover:bg-[#E1EFE6]"
                >
                  Use Demo Kirana
                </button>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-stone-700">
                Shop Name
                <input
                  required
                  minLength={2}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm focus:border-cyanbrand focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Shopkeeper / Owner Name
                <input
                  required
                  minLength={2}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-stone-700">
                Shop Type
                <select
                  value={shopType}
                  onChange={(e) => setShopType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-cyanbrand focus:outline-none"
                >
                  {SHOP_TYPES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Mobile Number
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 98xxxxxxxx"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-mono focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-stone-700">Shop Opened Since (Year & Month; Day optional)</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    computedAgeMonths >= 3 ? "bg-[#ECF4EF] text-emeraldbrand" : "bg-red-50 text-red-700"
                  }`}
                >
                  {computedAgeMonths} months · {computedAgeMonths >= 3 ? "Eligible" : "Needs 3+ months"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={estYear}
                  onChange={(e) => setEstYear(Number(e.target.value))}
                  className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs"
                >
                  {Array.from({ length: 40 }, (_, i) => curYear - i).map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                <select
                  value={estMonth}
                  onChange={(e) => setEstMonth(Number(e.target.value))}
                  className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>{m}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={estDay}
                  onChange={(e) => setEstDay(e.target.value)}
                  placeholder="Day (optional)"
                  className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-stone-700">
                Preferred Language
                <select
                  value={merchantLang}
                  onChange={(e) => setMerchantLang(e.target.value as "hi" | "mr" | "en")}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-cyanbrand focus:outline-none"
                >
                  <option value="hi">Hindi (हिंदी)</option>
                  <option value="mr">Marathi (मराठी)</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Paytm Soundbox ID
                <input
                  required
                  minLength={4}
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-mono focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-stone-700">
                GSTIN (optional)
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="27AAZPR...."
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs uppercase focus:border-cyanbrand focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                PAN (optional)
                <input
                  value={panNo}
                  onChange={(e) => setPanNo(e.target.value)}
                  placeholder="ABCDE1234F"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs uppercase focus:border-cyanbrand focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Aadhaar (optional)
                <input
                  value={aadhaarNo}
                  onChange={(e) => setAadhaarNo(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs focus:border-cyanbrand focus:outline-none"
                />
              </label>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-700 mb-2">Approximate Stock Category</span>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {(["low", "mid", "high"] as StockBand[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBand(b)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      band === b
                        ? "border-navy bg-navy text-white shadow-sm"
                        : "border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100"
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
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Store className="h-4 w-4" />
              Create Versioned Dukaan Passport
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Digital Passport Credential */}
            <div className="rounded-3xl border-2 border-navy bg-[#1B4332] p-6 text-white shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-200">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Dukaan Restart Passport · Version {passport.version}
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold">{passport.shop_name}</h2>
                  <p className="text-sm text-stone-200">
                    {passport.shop_type || "Kirana & General Store"} · Owner: <b>{passport.owner_name}</b>
                  </p>
                </div>
                <div className="text-center">
                  <div className="rounded-2xl bg-white p-2 shadow-sm">
                    <QRCodeSVG value={qrValue} size={92} level="M" />
                  </div>
                  <div className="mt-1.5 text-[10px] font-semibold text-stone-200">Passport Verification QR</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white/10 p-4 text-xs sm:grid-cols-3">
                <div>
                  <div className="text-stone-300">Merchant ID</div>
                  <div className="mt-1 font-mono font-bold text-white">{passport.merchant_id}</div>
                </div>
                <div>
                  <div className="text-stone-300">Approx. Stock Category</div>
                  <div className="mt-1 font-extrabold uppercase text-stone-100">{passport.stock_band}</div>
                </div>
                <div>
                  <div className="text-stone-300">Soundbox / Device ID</div>
                  <div className="mt-1 font-mono font-bold text-white">{passport.device_id}</div>
                </div>
                <div>
                  <div className="text-stone-300">Date of Creation</div>
                  <div className="mt-1 font-mono text-white">{passport.created_at.slice(0, 10)}</div>
                </div>
                <div>
                  <div className="text-stone-300">Operating Since</div>
                  <div className="mt-1 font-mono text-white">
                    {passport.shop_established || `${passport.shop_age_months ?? 12} mo ago`}
                  </div>
                </div>
                <div>
                  <div className="text-stone-300">Selected Tier</div>
                  <div className="mt-1 font-bold text-white">
                    ₹{tierDaily}/d (₹{tierAnnual.toLocaleString("en-IN")}/yr){" "}
                    <span className="ml-1 rounded bg-white/20 px-1.5 py-0.5 text-[9px] uppercase">
                      {policy?.status === "active" ? (policy.paused ? "Paused" : "Active") : "Not Active"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Masked Personal & KYC Details */}
              <div className="mt-4 rounded-2xl bg-black/15 p-4 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold uppercase tracking-wider text-stone-200">
                    Personal &amp; KYC Details ({revealed ? "Visible" : "Masked"})
                  </span>
                  <button
                    type="button"
                    disabled={kycLoading}
                    onClick={() => void toggleRevealKyc()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/25 disabled:opacity-50"
                  >
                    {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {kycLoading ? "Loading…" : revealed ? "Hide Details" : "Reveal Personal Details"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono">
                  <div>
                    <div className="font-sans text-[10px] text-stone-300">Mobile</div>
                    <div className="mt-0.5 text-white">{revealed && kycData ? (kycData.phone || "Not provided") : (passport.phone || maskPhone(passport.phone))}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-stone-300">GSTIN</div>
                    <div className="mt-0.5 text-white">{revealed && kycData ? (kycData.gstin || "Not provided") : (passport.gstin || maskGstin(passport.gstin))}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-stone-300">PAN</div>
                    <div className="mt-0.5 text-white">{revealed && kycData ? (kycData.pan_no || "Not provided") : (passport.pan_no || maskPan(passport.pan_no))}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-stone-300">Aadhaar</div>
                    <div className="mt-0.5 text-white">{revealed && kycData ? (kycData.aadhaar_no || "Not provided") : (passport.aadhaar_no || maskAadhaar(passport.aadhaar_no))}</div>
                  </div>
                </div>
                <div className="text-[10px] text-stone-300">
                  Server-side masked · {kycData?.aadhaar_note ?? "UIDAI rule: only the last 4 digits of Aadhaar are stored."}
                </div>
              </div>

              <div className="mt-3 text-[11px] text-stone-200">
                Cover limit for this tier: <b className="text-white">₹{tierCover.toLocaleString("en-IN")}</b> · Scanning the QR on any mobile phone displays plain shop verification text (for payment QR, use Step 6: Restart &amp; Backup QR).
              </div>

              {passport.seal_hash && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 px-3.5 py-2.5 text-[11px]">
                  <div>
                    <span className="font-mono text-stone-200">
                      SHA-256 Seal: <b className="text-white">{passport.seal_hash.slice(0, 16)}…</b>
                    </span>
                    <div className="text-[10px] text-stone-300">
                      Public one-way fingerprint — safe to display, cannot be reversed to read personal data.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/app/certificate")}
                    className="rounded-lg bg-white/15 px-3 py-1 font-bold text-white hover:bg-white/25"
                  >
                    Print / Save Certificate PDF →
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="text-xs text-stone-600">
                Want to test registering a brand-new merchant or test the 3-month eligibility rule?
              </div>
              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-bold text-navy hover:bg-stone-100"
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
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-navy">Update Approximate Stock Category</h3>
                <p className="text-xs text-stone-500">
                  Current: {t.bandLabels[passport.stock_band]} · Updating creates v{passport.version + 1}
                </p>
              </div>
              <RefreshCw className="h-4 w-4 text-stone-400" />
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
                      ? "border-emeraldbrand bg-[#ECF4EF] text-emeraldbrand font-bold"
                      : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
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
              onClick={() => navigate("/app/cover")}
              className="min-h-[48px] w-full rounded-xl bg-cyanbrand px-4 py-3 text-sm font-bold text-white hover:bg-[#143326]"
            >
              Continue to Cover &amp; Consent →
            </button>
          </div>
        )}

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy">
            <BadgeCheck className="h-4 w-4 text-emeraldbrand" />
            Why the Passport Is Our X-Factor
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            In a crisis, small merchants abandon lengthy claim forms. During onboarding, the dated Passport locks the
            merchant’s shop identity, declared stock band, and Paytm device serial so a short voice report immediately
            produces an insurer-ready FNOL.
          </p>
          <ul className="space-y-1.5 text-xs text-stone-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" /> Shopkeeper identity &amp; masked KYC
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" /> Versioned stock category &amp; selected tier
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
