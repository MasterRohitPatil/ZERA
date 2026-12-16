import { useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  BarChart3,
  FlaskConical,
  Home,
  LayoutDashboard,
  Menu,
  Mic,
  QrCode,
  RotateCcw,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";

export function AppShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    lang,
    setLang,
    health,
    passport,
    policy,
    offerBundle,
    claims,
    tickets,
    busy,
    error,
    clearError,
    seedDemo,
    resetDemo,
  } = useZera();

  const t = COPY[lang];
  const isLive = health?.ai_mode === "live" && health?.live_key_present;
  const routeMeta = t.routes[pathname] ?? t.routes["/"];

  const navGroups = [
    {
      heading: t.navGroups.overview,
      items: [{ to: "/", label: t.nav.overview, icon: LayoutDashboard, badge: null as string | null }],
    },
    {
      heading: t.navGroups.merchant,
      items: [
        { to: "/merchant", label: t.nav.shopHome, icon: Store, badge: null },
        {
          to: "/merchant/passport",
          label: t.nav.passport,
          icon: BadgeCheck,
          badge: passport ? `v${passport.version}` : null,
        },
        {
          to: "/merchant/cover",
          label: t.nav.cover,
          icon: Shield,
          badge: policy ? "Active" : offerBundle ? `₹${offerBundle.offer.daily_amount_inr}/d` : null,
        },
        {
          to: "/merchant/claims",
          label: t.nav.claims,
          icon: Mic,
          badge: claims.length > 0 ? String(claims.length) : null,
        },
        {
          to: "/merchant/restart",
          label: t.nav.restart,
          icon: QrCode,
          badge: tickets.length > 0 ? "Ticket" : null,
        },
      ],
    },
    {
      heading: t.navGroups.console,
      items: [
        { to: "/console/economics", label: t.nav.economics, icon: BarChart3, badge: null },
        { to: "/console/pilot", label: t.nav.pilot, icon: FlaskConical, badge: "45d" },
        { to: "/console/governance", label: t.nav.governance, icon: Scale, badge: null },
      ],
    },
  ];

  const mobileTabs = [
    { to: "/merchant", label: t.mobileNav.home, icon: Home, exact: true },
    { to: "/merchant/passport", label: t.mobileNav.passport, icon: BadgeCheck, exact: false },
    { to: "/merchant/cover", label: t.mobileNav.cover, icon: Shield, exact: false },
    { to: "/merchant/claims", label: t.mobileNav.claim, icon: Mic, exact: false },
    { to: "/merchant/restart", label: t.mobileNav.restart, icon: QrCode, exact: false },
  ];

  async function handleSeed() {
    const p = await seedDemo();
    if (p && pathname === "/") navigate("/merchant");
  }

  async function handleReset() {
    await resetDemo();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#071A33] text-slate-200">
      {/* Brand */}
      <div className="border-b border-white/10 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              navigate("/");
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyanbrand text-[#071A33]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">Zera</div>
              <div className="text-[11px] font-medium text-sky-300">Dukaan Restart Rail</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isLive ? "bg-emerald-500/20 text-emerald-300" : "bg-sky-500/20 text-sky-200"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-emerald-400" : "bg-sky-300"}`} />
            {isLive ? "LIVE AI · Groq Whisper + GPT-OSS" : "DEMO MODE · Keyless Rules"}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((grp) => (
          <div key={grp.heading}>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {grp.heading}
            </div>
            <div className="space-y-1">
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/" || item.to === "/merchant"}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                        isActive
                          ? "bg-cyanbrand text-[#071A33] font-bold shadow-sm"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isActive ? "bg-[#071A33]/15 text-[#071A33]" : "bg-white/10 text-sky-200"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Demo Controls */}
      <div className="border-t border-white/10 p-3.5 space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSeed()}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyanbrand px-3 py-2 text-xs font-bold text-[#071A33] hover:bg-sky-400 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {t.loadDemo}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleReset()}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.resetSandbox}
        </button>
        <p className="text-[10px] leading-relaxed text-slate-400">
          Mock insurer & synthetic data. AI never sets premiums or decides claims.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden bg-[#071A33] lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold text-navy sm:text-lg">{routeMeta.title}</h1>
                <p className="hidden truncate text-xs text-slate-500 sm:block">{routeMeta.subtitle}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {passport ? (
                <button
                  type="button"
                  onClick={() => navigate("/merchant/passport")}
                  className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left hover:bg-slate-100 md:flex"
                >
                  <Store className="h-3.5 w-3.5 text-emeraldbrand" />
                  <div className="text-[11px] leading-tight">
                    <div className="font-bold text-slate-800">{passport.shop_name}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {passport.device_id} · {passport.stock_band.toUpperCase()}
                    </div>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSeed()}
                  className="hidden items-center gap-1.5 rounded-xl bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 sm:inline-flex"
                >
                  <Sparkles className="h-3.5 w-3.5 text-cyanbrand" />
                  {t.loadDemo}
                </button>
              )}

              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-slate-50"
              >
                {lang === "en" ? "हिंदी" : "EN"}
              </button>
            </div>
          </div>
        </header>

        {/* Global Error Banner */}
        {error && (
          <div className="mx-auto mt-3 w-full max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
              <span>{error}</span>
              <button type="button" onClick={clearError} className="underline">
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.exact}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                    isActive ? "text-navy font-bold" : "text-slate-500"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`rounded-full px-3 py-1 ${isActive ? "bg-sky-100 text-navy" : ""}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="truncate">{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
