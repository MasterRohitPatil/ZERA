import { useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Home,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareWarning,
  Mic,
  QrCode,
  ReceiptText,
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
import type { Lang, Role } from "../types";
import { SahayakDrawer } from "./SahayakDrawer";

export function AppShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const {
    lang,
    setLang,
    role,
    switchRole,
    health,
    passport,
    policy,
    claims,
    tickets,
    notifications,
    markAllRead,
    toasts,
    dismissToast,
    demoSteps,
    busy,
    seedDemo,
    resetDemo,
  } = useZera();

  const t = COPY[lang];
  const isLive = health?.ai_mode === "live" && health?.live_key_present;
  const routeMeta = t.routes[pathname] ?? t.routes["/"];
  const doneCount = demoSteps.filter((s) => s.done).length;

  const navGroups = [
    {
      heading: t.navGroups.overview,
      items: [{ to: "/", label: t.nav.overview, icon: LayoutDashboard, badge: null as string | null }],
    },
    {
      heading: t.navGroups.merchant,
      items: [
        { to: "/merchant", label: t.nav.shopHome, icon: Store, badge: null },
        { to: "/merchant/passport", label: t.nav.passport, icon: BadgeCheck, badge: passport ? `v${passport.version}` : null },
        { to: "/merchant/cover", label: t.nav.cover, icon: Shield, badge: policy ? policy.status : null },
        { to: "/merchant/ledger", label: t.nav.ledger, icon: ReceiptText, badge: null },
        { to: "/merchant/claims", label: t.nav.claims, icon: Mic, badge: claims.length > 0 ? String(claims.length) : null },
        { to: "/merchant/restart", label: t.nav.restart, icon: QrCode, badge: tickets.length > 0 ? "Ticket" : null },
      ],
    },
    {
      heading: t.navGroups.insurer,
      items: [{ to: "/insurer", label: t.nav.insurerDesk, icon: ClipboardCheck, badge: role === "insurer" ? "Active" : null }],
    },
    {
      heading: t.navGroups.console,
      items: [
        { to: "/console/portfolio", label: t.nav.portfolio, icon: Briefcase, badge: role === "ops" ? "Active" : null },
        { to: "/console/economics", label: t.nav.economics, icon: BarChart3, badge: null },
        { to: "/console/pilot", label: t.nav.pilot, icon: FlaskConical, badge: "45d" },
        { to: "/console/governance", label: t.nav.governance, icon: Scale, badge: null },
      ],
    },
    {
      heading: t.navGroups.help,
      items: [
        { to: "/help/grievance", label: t.nav.grievance, icon: MessageSquareWarning, badge: null },
        { to: "/help/privacy", label: t.nav.privacy, icon: Lock, badge: null },
      ],
    },
  ];

  const mobileTabs = [
    { to: "/merchant", label: t.mobileNav.home, icon: Home, exact: true },
    { to: "/merchant/cover", label: t.mobileNav.cover, icon: Shield, exact: false },
    { to: "/merchant/ledger", label: t.mobileNav.ledger, icon: ReceiptText, exact: false },
    { to: "/merchant/claims", label: t.mobileNav.claim, icon: Mic, exact: false },
    { to: "/merchant/restart", label: t.mobileNav.restart, icon: QrCode, exact: false },
  ];

  async function handleRoleSwitch(r: Role) {
    await switchRole(r);
    if (r === "insurer") navigate("/insurer");
    if (r === "ops") navigate("/console/portfolio");
    if (r === "merchant") navigate("/merchant");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#071A33] text-slate-200">
      <div className="border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              navigate("/");
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyanbrand text-[#071A33]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold leading-none text-white">Zera</div>
              <div className="text-[10px] font-medium text-sky-300">Dukaan Restart Rail · v2</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Demo Role Switcher */}
        <div className="mt-3">
          <div className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">Demo Role Switcher</div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/10 p-1">
            {(["merchant", "insurer", "ops"] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                disabled={busy}
                onClick={() => void handleRoleSwitch(r)}
                className={`rounded-lg py-1 text-[10px] font-bold capitalize transition ${
                  role === r ? "bg-cyanbrand text-[#071A33]" : "text-slate-300 hover:bg-white/10"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
              isLive ? "bg-emerald-500/20 text-emerald-300" : "bg-sky-500/20 text-sky-200"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-emerald-400" : "bg-sky-300"}`} />
            {isLive
              ? `LIVE AI · ${health?.providers?.gemini ? "Gemini" : ""}${health?.providers?.gemini && health?.providers?.groq ? " + " : ""}${health?.providers?.groq ? "Groq" : ""}`
              : "DEMO MODE · Keyless"}
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-3.5 overflow-y-auto px-3 py-3">
        {navGroups.map((grp) => (
          <div key={grp.heading}>
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{grp.heading}</div>
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/" || item.to === "/merchant"}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        isActive ? "bg-cyanbrand text-[#071A33] font-bold" : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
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

      <div className="border-t border-white/10 p-3 space-y-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const p = await seedDemo();
            if (p && pathname === "/") navigate("/merchant");
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyanbrand px-3 py-2 text-xs font-bold text-[#071A33] hover:bg-sky-400 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {t.loadDemo}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void resetDemo()}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RotateCcw className="h-3 w-3" />
          {t.resetSandbox}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-900">
      <aside className="hidden bg-[#071A33] print:hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex print:hidden lg:hidden">
          <div className="w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold text-navy sm:text-base">{routeMeta.title}</h1>
                <p className="hidden truncate text-[11px] text-slate-500 sm:block">{routeMeta.subtitle}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setGuideOpen((o) => !o)}
                className="hidden items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-navy hover:bg-sky-100 md:inline-flex"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emeraldbrand" />
                Demo {doneCount}/{demoSteps.length}
              </button>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((o) => !o)}
                  className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.unread_count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                      {notifications.unread_count}
                    </span>
                  )}
                </button>
                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-navy">Inbox ({notifications.items.length})</span>
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="text-[11px] font-bold text-cyanbrand hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.items.length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-500">No notifications yet.</div>
                      ) : (
                        notifications.items.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.is_read ? "border-slate-100 bg-slate-50" : "border-sky-200 bg-sky-50/70"
                            }`}
                          >
                            <div className="font-bold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-600">{n.body}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 3-Language Toggle */}
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                {([["en", "EN"], ["hi", "हिं"], ["mr", "मर"]] as [Lang, string][]).map(([code, lbl]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                      lang === code ? "bg-navy text-white" : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Guided Demo Path Popover */}
        {guideOpen && (
          <div className="fixed right-4 top-16 z-40 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl print:hidden">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-navy">Jury Demo Checklist ({doneCount}/7)</span>
              <button type="button" onClick={() => setGuideOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {demoSteps.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    navigate(s.to);
                    setGuideOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                    s.done ? "bg-teal-50 font-bold text-emeraldbrand" : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{s.label}</span>
                  <span>{s.done ? "✓" : "→"}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed right-4 top-16 z-50 space-y-2 print:hidden">
            {toasts.map((tst) => (
              <div
                key={tst.id}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-lg ${
                  tst.kind === "success"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : tst.kind === "error"
                      ? "border-red-300 bg-red-50 text-red-900"
                      : tst.kind === "warning"
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-sky-300 bg-sky-50 text-navy"
                }`}
              >
                <span>{tst.text}</span>
                <button type="button" onClick={() => dismissToast(tst.id)} className="opacity-60 hover:opacity-100">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-[11px] text-slate-500 print:hidden sm:px-6 lg:px-8">
          Zera is a distribution interface. Cover, pricing, and claims are decided by the licensed insurer (Demo General
          Insurance Co., fictional mock). IRDAI intermediary route (corporate agent or broker) to be confirmed by counsel.
        </footer>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur print:hidden lg:hidden">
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

      <SahayakDrawer />
    </div>
  );
}
