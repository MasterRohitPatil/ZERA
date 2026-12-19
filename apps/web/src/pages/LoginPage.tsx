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
    params.get("mode") === "register" ? "register" : "signin"
  );
  const [identifier, setIdentifier] = useState("");

  // Register form
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [merchantLang, setMerchantLang] = useState<Lang>("en");
  const [ageMonths, setAgeMonths] = useState(12);
  const [band, setBand] = useState<StockBand>("mid");
  const [deviceId, setDeviceId] = useState("SB-");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const res = await loginByIdentifier(identifier);
    if (res) navigate("/app");
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const res = await onboard({
      shop_name: shopName,
      owner_name: ownerName,
      phone,
      language: merchantLang,
      shop_age_months: ageMonths,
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
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Shop age (months)
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={ageMonths}
                    onChange={(e) => setAgeMonths(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Language
                  <select
                    value={merchantLang}
                    onChange={(e) => setMerchantLang(e.target.value as Lang)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिंदी)</option>
                    <option value="mr">Marathi (मराठी)</option>
                  </select>
                </label>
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
