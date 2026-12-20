import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck, Store } from "lucide-react";
import { useZera } from "../context/ZeraContext";
import type { Lang, StockBand } from "../types";

export function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { busy, loginByIdentifier, onboard, enterDemoAccount } = useZera();

  const [tab, setTab] = useState<"signin" | "register" | "partner">(
    params.get("mode") === "register"
      ? "register"
      : params.get("mode") === "partner"
        ? "partner"
        : "signin"
  );
  const [identifier, setIdentifier] = useState("");

  // Register form
  const curYear = new Date().getFullYear();
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopType, setShopType] = useState("Kirana & General Store");
  const [phone, setPhone] = useState("");
  const [merchantLang, setMerchantLang] = useState<Lang>("en");
  const [estYear, setEstYear] = useState(curYear - 1);
  const [estMonth, setEstMonth] = useState(6);
  const [estDay, setEstDay] = useState("");
  const [gstin, setGstin] = useState("");
  const [panNo, setPanNo] = useState("");
  const [aadhaarNo, setAadhaarNo] = useState("");
  const [showOptionalKyc, setShowOptionalKyc] = useState(false);
  const [band, setBand] = useState<StockBand>("mid");
  const [deviceId, setDeviceId] = useState("SB-");

  const computedAgeMonths = Math.max(
    0,
    (curYear - estYear) * 12 + (new Date().getMonth() + 1 - estMonth)
  );

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const res = await loginByIdentifier(identifier);
    if (res) navigate("/app");
  }

  async function handleRegister(e: React.FormEvent) {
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
    if (res) navigate("/app");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-10 text-[#1C1917] page-enter">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#1B4332]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B4332] text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-sm font-extrabold">Zera</span>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F5F3EE] p-1 text-xs font-semibold">
            {(
              [
                ["signin", "Sign in"],
                ["register", "New shop"],
                ["partner", "Partners"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg py-2 transition-colors ${
                  tab === k ? "bg-white text-[#1B4332] shadow-sm font-bold" : "text-stone-600 hover:text-[#1C1917]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {tab === "signin" && (
            <form onSubmit={(e) => void handleSignIn(e)} className="mt-6 space-y-4">
              <div>
                <h1 className="text-lg font-extrabold text-[#1C1917]">Welcome back</h1>
                <p className="mt-1 text-xs text-stone-500">
                  Enter your registered phone number or Merchant ID to open your shop dashboard.
                </p>
              </div>
              <label className="block text-xs font-semibold text-stone-700">
                Phone number or Merchant ID
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. +91 9823040821 or mer_demo_sharma"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={busy || identifier.trim().length < 3}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-50"
              >
                Sign in <ArrowRight className="h-4 w-4" />
              </button>
              <div className="rounded-xl bg-[#F5F3EE] p-3 text-[11px] text-stone-600">
                Don’t have an account yet? Use <b>New shop</b> above, or jump straight into a sandbox from{" "}
                <Link to="/#demo-accounts" className="font-semibold text-[#1B4332] underline">
                  Demo accounts
                </Link>
                .
              </div>
            </form>
          )}

          {tab === "register" && (
            <form onSubmit={(e) => void handleRegister(e)} className="mt-6 space-y-3.5">
              <div>
                <h1 className="text-lg font-extrabold text-[#1C1917]">Register your shop</h1>
                <p className="mt-1 text-xs text-stone-500">
                  Creates your dated Dukaan Passport. Shop must be at least 3 months old with a Paytm device.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Shop name
                  <input
                    required
                    minLength={2}
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Patel Kirana"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Owner name
                  <input
                    required
                    minLength={2}
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Suresh Patel"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Phone number
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98xxxxxxxx"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Soundbox ID
                  <input
                    required
                    minLength={4}
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 font-mono text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-stone-700">Shop opened (Year &amp; Month)</span>
                  <span className={computedAgeMonths >= 3 ? "font-bold text-[#1B4332]" : "font-bold text-red-700"}>
                    {computedAgeMonths} mo · {computedAgeMonths >= 3 ? "Eligible" : "Needs 3+ mo"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={estYear}
                    onChange={(e) => setEstYear(Number(e.target.value))}
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {Array.from({ length: 40 }, (_, i) => curYear - i).map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                  <select
                    value={estMonth}
                    onChange={(e) => setEstMonth(Number(e.target.value))}
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, idx) => (
                      <option key={m} value={idx + 1}>{m}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={estDay}
                    onChange={(e) => setEstDay(e.target.value)}
                    placeholder="Day (opt)"
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setShowOptionalKyc((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-stone-700 hover:text-[#1B4332]"
                >
                  <span>+ Optional Shop Type &amp; KYC <span className="font-normal text-stone-500">(GSTIN not required for small/street shops)</span></span>
                  <span>{showOptionalKyc ? "−" : "+"}</span>
                </button>
                {showOptionalKyc && (
                  <div className="space-y-2.5 border-t border-stone-200 p-3">
                    <label className="block text-xs font-semibold text-stone-700">
                      Shop type
                      <select
                        value={shopType}
                        onChange={(e) => setShopType(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
                      >
                        {[
                          "Kirana & General Store",
                          "Medical / Pharmacy",
                          "Clothing & Garments",
                          "Electronics & Mobile",
                          "Hardware & Electricals",
                          "Bakery / Sweet Shop",
                          "Stationery & Books",
                          "Other Small Retail",
                        ].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-stone-700">
                      Language
                      <select
                        value={merchantLang}
                        onChange={(e) => setMerchantLang(e.target.value as Lang)}
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
                      >
                        <option value="en">English</option>
                        <option value="hi">Hindi (हिंदी)</option>
                        <option value="mr">Marathi (मराठी)</option>
                      </select>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value)}
                        placeholder="GSTIN (opt)"
                        className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-[11px] uppercase focus:border-[#1B4332] focus:outline-none"
                      />
                      <input
                        value={panNo}
                        onChange={(e) => setPanNo(e.target.value)}
                        placeholder="PAN (opt)"
                        className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-[11px] uppercase focus:border-[#1B4332] focus:outline-none"
                      />
                      <input
                        value={aadhaarNo}
                        onChange={(e) => setAadhaarNo(e.target.value)}
                        placeholder="Aadhaar (last 4)"
                        className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-[11px] focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div>
                <span className="block text-xs font-semibold text-stone-700 mb-1.5">Rough stock band</span>
                <div className="grid grid-cols-3 gap-2">
                  {(["low", "mid", "high"] as StockBand[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBand(b)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                        band === b
                          ? "border-[#1B4332] bg-[#1B4332] text-white"
                          : "border-stone-200 bg-[#FAF9F6] text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <div className="uppercase">{b}</div>
                      <div className="text-[10px] opacity-80">
                        {b === "low" ? "₹10/d" : b === "mid" ? "₹20/d" : "₹30/d"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-50"
              >
                <Store className="h-4 w-4" /> Create shop account
              </button>
            </form>
          )}

          {tab === "partner" && (
            <div className="mt-6 space-y-3">
              <div>
                <h1 className="text-lg font-extrabold text-[#1C1917]">Partner portals</h1>
                <p className="mt-1 text-xs text-stone-500">
                  Separate role-guarded views for the licensed insurer and Paytm operations team.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await enterDemoAccount("insurer");
                  if (ok) navigate("/insurer");
                }}
                className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-left transition-colors hover:border-[#1B4332]"
              >
                <div>
                  <div className="text-sm font-bold text-[#1C1917]">Licensed Insurer Desk</div>
                  <div className="text-xs text-stone-500">Review claims and issue decisions</div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#1B4332]" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await enterDemoAccount("ops");
                  if (ok) navigate("/console/portfolio");
                }}
                className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-left transition-colors hover:border-[#1B4332]"
              >
                <div>
                  <div className="text-sm font-bold text-[#1C1917]">Paytm Ops &amp; Economics</div>
                  <div className="text-xs text-stone-500">Portfolio, ₹0 float, model &amp; audit verifier</div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#1B4332]" />
              </button>
              <p className="text-[11px] text-stone-500">
                Uses signed sandbox JWTs when <code>ZERA_DEMO_AUTH=true</code>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
