import { useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  Menu,
  MessageSquareWarning,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ReceiptText,
  Scale,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";
import type { Lang } from "../types";
import { SahayakDrawer } from "./SahayakDrawer";

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
  step?: number;
  badge?: string | null;
  badgeTone?: "neutral" | "active" | "paused";
}

interface NavGroup {
  id: string;
  label: string;
  icon: typeof Home;
  items: NavItem[];
}

const ROLE_META: Record<string, { label: string; pillClass: string }> = {
  merchant: {
    label: "Merchant Portal",
    pillClass: "border-[#1B4332]/25 bg-[#ECF4EF] text-[#1B4332]",
  },
  insurer: {
    label: "Licensed Insurer",
    pillClass: "border-amber-300 bg-amber-50 text-amber-900",
  },
  ops: {
    label: "Paytm Ops",
    pillClass: "border-stone-300 bg-stone-100 text-stone-900",
  },
};

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    help: false,
  });

  const { pathname } = useLocation();
  const navigate = useNavigate();

  const {
    lang,
    setLang,
    role,
    isDemoSession,
    health,
    passport,
    policy,
    claims,
    notifications,
    markAllRead,
    toasts,
    dismissToast,
    logout,
  } = useZera();

  const t = COPY[lang];
  const routeMeta = t.routes[pathname] ?? t.routes["/app"];
  const primaryAI = health?.primary_provider ?? "demo";
  const roleMeta = ROLE_META[role] ?? ROLE_META.merchant;

  const coverBadge =
    policy?.status === "active"
      ? policy.paused
        ? { text: "Paused", tone: "paused" as const }
        : { text: "Active", tone: "active" as const }
      : null;

  const linearItems: NavItem[] =
    role === "merchant"
      ? [
          { to: "/app", label: "Dashboard", icon: Home, end: true, step: 1 },
          {
            to: "/app/passport",
            label: "Dukaan Passport",
            icon: BadgeCheck,
            step: 2,
            badge: passport ? `v${passport.version}` : null,
            badgeTone: "neutral",
          },
          {
            to: "/app/cover",
            label: "Cover & Consent",
            icon: Shield,
            step: 3,
            badge: coverBadge?.text ?? null,
            badgeTone: coverBadge?.tone ?? "neutral",
          },
          { to: "/app/ledger", label: "Deduction Ledger", icon: ReceiptText, step: 4 },
          {
            to: "/app/claims",
            label: "Voice Claim",
            icon: Mic,
            step: 5,
            badge: claims.length > 0 ? String(claims.length) : null,
            badgeTone: "neutral",
          },
          { to: "/app/restart", label: "Restart & Backup QR", icon: QrCode, step: 6 },
        ]
      : role === "insurer"
        ? [
            { to: "/insurer", label: "Claims Desk", icon: ClipboardCheck, end: true, step: 1 },
            { to: "/console/governance", label: "Audit Trail & Rules", icon: Scale, step: 2 },
          ]
        : [
            { to: "/console/portfolio", label: "Ops Portfolio", icon: Briefcase, end: true, step: 1 },
            { to: "/console/economics", label: "Unit Economics", icon: BarChart3, step: 2 },
            { to: "/console/pilot", label: "45-Day Pilot", icon: FlaskConical, step: 3 },
            { to: "/console/governance", label: "Audit Trail & Rules", icon: Scale, step: 4 },
          ];

  const helpGroup: NavGroup = {
    id: "help",
    label: "Certificate & Help",
    icon: HelpCircle,
    items: [
      { to: "/app/certificate", label: "Policy Certificate", icon: BadgeCheck },
      { to: "/help/grievance", label: "Grievance & IRDAI", icon: MessageSquareWarning },
      { to: "/help/privacy", label: "Privacy & DPDP", icon: Lock },
    ],
  };

  const brandTarget = linearItems[0]?.to ?? "/app";

  const mobileTabs: NavItem[] =
    role === "merchant"
      ? [
          { to: "/app", label: t.mobileNav.home, icon: Home },
          { to: "/app/cover", label: t.mobileNav.cover, icon: Shield },
          { to: "/app/ledger", label: t.mobileNav.ledger, icon: ReceiptText },
          { to: "/app/claims", label: t.mobileNav.claim, icon: Mic },
          { to: "/app/restart", label: t.mobileNav.restart, icon: QrCode },
        ]
      : role === "insurer"
        ? [
            { to: "/insurer", label: "Claims", icon: ClipboardCheck },
            { to: "/console/governance", label: "Audit", icon: Scale },
          ]
        : [
            { to: "/console/portfolio", label: "Portfolio", icon: Briefcase },
            { to: "/console/economics", label: "Economics", icon: BarChart3 },
            { to: "/console/pilot", label: "Pilot", icon: FlaskConical },
            { to: "/console/governance", label: "Audit", icon: Scale },
          ];

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSignOut() {
    logout();
    navigate("/");
  }

  const sidebarContent = (isMobileDrawer = false) => {
    const narrow = collapsed && !isMobileDrawer;
    return (
      <div className="flex h-full flex-col bg-[#F5F3EE] text-[#1C1917] border-r border-stone-200">
        {/* Brand & Collapse Toggle */}
        <div className="flex items-center justify-between border-b border-stone-200 px-3.5 py-3.5">
          <button
            type="button"
            onClick={() => {
              navigate(brandTarget);
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2.5 overflow-hidden text-left"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B4332] text-white">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            {!narrow && (
              <div className="truncate">
                <div className="text-sm font-extrabold leading-none text-[#1C1917]">Zera</div>
                <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                  {role} {isDemoSession ? "· Demo" : ""}
                </div>
              </div>
            )}
          </button>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-[#1C1917]"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-lg p-1 text-stone-500 hover:bg-stone-200"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {!narrow && (
            <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
              {role === "merchant" ? "Demo Flow (1 → 6)" : role === "insurer" ? "Insurer Desk" : "Ops Console"}
            </div>
          )}

          {linearItems.map((item) => {
            const ItemIcon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.step ? `${item.step}. ${item.label}` : item.label}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                    isActive ? "bg-[#1B4332] text-white" : "text-stone-700 hover:bg-stone-200/60"
                  } ${narrow ? "justify-center px-0" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2 truncate">
                      {!narrow && item.step !== undefined && (
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-semibold ${
                            isActive ? "bg-white/20 text-white" : "bg-stone-200/80 text-stone-600"
                          }`}
                        >
                          {item.step}
                        </span>
                      )}
                      <ItemIcon className="h-4 w-4 shrink-0" />
                      {!narrow && <span className="truncate">{item.label}</span>}
                    </span>
                    {!narrow && item.badge && (
                      <span
                        className={`ml-1 shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : item.badgeTone === "active"
                              ? "bg-[#ECF4EF] text-[#1B4332]"
                              : item.badgeTone === "paused"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-stone-200 text-stone-700"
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

          {role === "merchant" && (
            <div className="pt-2 mt-2 border-t border-stone-200/80">
              {narrow ? (
                <div className="space-y-1">
                  {helpGroup.items.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        className={({ isActive }) =>
                          `flex items-center justify-center rounded-xl py-2 transition-colors ${
                            isActive ? "bg-[#1B4332] text-white" : "text-stone-600 hover:bg-stone-200/60"
                          }`
                        }
                      >
                        <ItemIcon className="h-4 w-4" />
                      </NavLink>
                    );
                  })}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => toggleGroup(helpGroup.id)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-stone-600 transition-colors hover:bg-stone-200/60 hover:text-[#1C1917]"
                  >
                    <span className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 shrink-0" />
                      <span>{helpGroup.label}</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        openGroups.help ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div className="accordion-body" data-open={Boolean(openGroups.help)}>
                    <div className="accordion-inner space-y-0.5 pl-4 pt-1">
                      {helpGroup.items.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setDrawerOpen(false)}
                            className={({ isActive }) =>
                              `flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                                isActive
                                  ? "bg-[#1B4332] text-white font-semibold"
                                  : "text-stone-700 hover:bg-stone-200/60"
                              }`
                            }
                          >
                            <ItemIcon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </nav>

        <div className="border-t border-stone-200 p-2.5 space-y-1.5">
          {!narrow && passport && role === "merchant" && (
            <div className="rounded-xl bg-white px-3 py-2 border border-stone-200">
              <div className="truncate text-xs font-bold text-[#1C1917]">{passport.shop_name}</div>
              <div className="font-mono text-[10px] text-stone-500">{passport.device_id}</div>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-200/70 ${
              narrow ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!narrow && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      <aside
        className={`hidden print:hidden lg:block lg:shrink-0 transition-[width] duration-200 ${
          collapsed ? "lg:w-[68px]" : "lg:w-60"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex print:hidden lg:hidden">
          <div className="w-64 max-w-[82vw]">{sidebarContent(true)}</div>
          <div className="flex-1 bg-stone-900/40" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold text-[#1C1917] sm:text-base">{routeMeta.title}</h1>
                <p className="hidden truncate text-[11px] text-stone-500 sm:block">{routeMeta.subtitle}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${roleMeta.pillClass}`}
              >
                {roleMeta.label}
              </span>

              <span
                className="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-stone-600 sm:inline-flex"
                title="Active AI provider"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${primaryAI === "demo" ? "bg-stone-400" : "bg-[#1B4332]"}`} />
                {primaryAI === "gemini" ? "Gemini AI" : primaryAI === "groq" ? "Groq AI" : "Demo Rules"}
              </span>

              {role === "merchant" && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setBellOpen((o) => !o)}
                    className="relative rounded-lg border border-stone-200 bg-white p-2 text-stone-700 hover:bg-stone-50"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {notifications.unread_count > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B45309] px-1 text-[9px] font-bold text-white">
                        {notifications.unread_count}
                      </span>
                    )}
                  </button>
                  {bellOpen && (
                    <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-stone-200 bg-white p-3 shadow-lg">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1C1917]">Notifications</span>
                        <button
                          type="button"
                          onClick={() => void markAllRead()}
                          className="text-[11px] font-semibold text-[#1B4332] hover:underline"
                        >
                          Mark read
                        </button>
                      </div>
                      <div className="mb-2 rounded-lg bg-[#F5F3EE] px-2 py-1 text-[10px] font-medium text-stone-600">
                        Channels: In-App · SMS · WhatsApp · Soundbox Voice (prod)
                      </div>
                      <div className="max-h-64 space-y-1.5 overflow-y-auto">
                        {notifications.items.length === 0 ? (
                          <div className="py-4 text-center text-xs text-stone-400">No updates yet.</div>
                        ) : (
                          notifications.items.map((n) => (
                            <div
                              key={n.id}
                              className={`rounded-xl border p-2.5 text-xs ${
                                n.is_read ? "border-stone-100 bg-stone-50" : "border-[#1B4332]/20 bg-[#ECF4EF]"
                              }`}
                            >
                              <div className="font-semibold text-[#1C1917]">{n.title}</div>
                              <div className="mt-0.5 text-[11px] text-stone-600">{n.body}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex rounded-lg border border-stone-200 bg-[#FAF9F6] p-0.5">
                {([["en", "EN"], ["hi", "हिं"], ["mr", "मर"]] as [Lang, string][]).map(([code, lbl]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      lang === code ? "bg-[#1B4332] text-white" : "text-stone-600 hover:bg-white"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        {toasts.length > 0 && (
          <div className="fixed right-4 top-16 z-50 space-y-2 print:hidden">
            {toasts.map((tst) => (
              <div
                key={tst.id}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-sm ${
                  tst.kind === "success"
                    ? "border-[#1B4332]/30 bg-[#ECF4EF] text-[#1B4332]"
                    : tst.kind === "error"
                      ? "border-red-300 bg-red-50 text-red-900"
                      : tst.kind === "warning"
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-stone-300 bg-white text-[#1C1917]"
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

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>

        <footer className="border-t border-stone-200 bg-white px-4 py-3 text-center text-[11px] text-stone-500 print:hidden">
          Zera is a distribution interface. Cover, pricing, and claims are decided by the licensed insurer (mock).
          IRDAI intermediary route to be confirmed by counsel.
        </footer>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white print:hidden lg:hidden">
        <div className={`grid ${mobileTabs.length === 2 ? "grid-cols-2" : mobileTabs.length === 4 ? "grid-cols-4" : "grid-cols-5"}`}>
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === "/app" || tab.to === "/insurer" || tab.to === "/console/portfolio"}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                    isActive ? "text-[#1B4332]" : "text-stone-500"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`rounded-full px-3 py-1 ${isActive ? "bg-[#ECF4EF]" : ""}`}>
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

      {role === "merchant" && <SahayakDrawer />}
    </div>
  );
}
