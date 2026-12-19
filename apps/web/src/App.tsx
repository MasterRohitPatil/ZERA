import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ZeraProvider, useZera } from "./context/ZeraContext";
import { CertificatePage } from "./pages/CertificatePage";
import { CoverConsentPage } from "./pages/CoverConsentPage";
import { EconomicsPage } from "./pages/EconomicsPage";
import { GovernancePage } from "./pages/GovernancePage";
import { GrievancePage } from "./pages/GrievancePage";
import { InsurerDeskPage } from "./pages/InsurerDeskPage";
import { LandingPage } from "./pages/LandingPage";
import { LedgerPage } from "./pages/LedgerPage";
import { LoginPage } from "./pages/LoginPage";
import { MerchantHomePage } from "./pages/MerchantHomePage";
import { OpsPortfolioPage } from "./pages/OpsPortfolioPage";
import { PassportPage } from "./pages/PassportPage";
import { PilotPage } from "./pages/PilotPage";
import { PrivacyRightsPage } from "./pages/PrivacyRightsPage";
import { RestartPage } from "./pages/RestartPage";
import { VoiceClaimPage } from "./pages/VoiceClaimPage";
import type { Role } from "./types";

function roleHome(role: Role): string {
  if (role === "insurer") return "/insurer";
  if (role === "ops") return "/console/portfolio";
  return "/app";
}

function RequireAuth({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { authReady, token, role } = useZera();

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-xs font-medium text-stone-500">
        Verifying session…
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!allow.includes(role)) {
    return <Navigate to={roleHome(role)} replace />;
  }

  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ZeraProvider>
        <Routes>
          {/* Public pages — no sidebar */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Merchant workspace — linear 1→6 flow */}
          <Route path="/app" element={<RequireAuth allow={["merchant"]}><MerchantHomePage /></RequireAuth>} />
          <Route path="/app/passport" element={<RequireAuth allow={["merchant"]}><PassportPage /></RequireAuth>} />
          <Route path="/app/certificate" element={<RequireAuth allow={["merchant"]}><CertificatePage /></RequireAuth>} />
          <Route path="/app/cover" element={<RequireAuth allow={["merchant"]}><CoverConsentPage /></RequireAuth>} />
          <Route path="/app/ledger" element={<RequireAuth allow={["merchant"]}><LedgerPage /></RequireAuth>} />
          <Route path="/app/claims" element={<RequireAuth allow={["merchant"]}><VoiceClaimPage /></RequireAuth>} />
          <Route path="/app/restart" element={<RequireAuth allow={["merchant"]}><RestartPage /></RequireAuth>} />
          <Route path="/help/grievance" element={<RequireAuth allow={["merchant"]}><GrievancePage /></RequireAuth>} />
          <Route path="/help/privacy" element={<RequireAuth allow={["merchant"]}><PrivacyRightsPage /></RequireAuth>} />

          {/* Partner workspaces — role-guarded */}
          <Route path="/insurer" element={<RequireAuth allow={["insurer"]}><InsurerDeskPage /></RequireAuth>} />
          <Route path="/console/portfolio" element={<RequireAuth allow={["ops"]}><OpsPortfolioPage /></RequireAuth>} />
          <Route path="/console/economics" element={<RequireAuth allow={["ops"]}><EconomicsPage /></RequireAuth>} />
          <Route path="/console/pilot" element={<RequireAuth allow={["ops"]}><PilotPage /></RequireAuth>} />
          <Route path="/console/governance" element={<RequireAuth allow={["ops", "insurer"]}><GovernancePage /></RequireAuth>} />

          {/* Friendly legacy aliases */}
          <Route path="/merchant" element={<Navigate to="/app" replace />} />
          <Route path="/merchant/passport" element={<Navigate to="/app/passport" replace />} />
          <Route path="/merchant/certificate" element={<Navigate to="/app/certificate" replace />} />
          <Route path="/merchant/cover" element={<Navigate to="/app/cover" replace />} />
          <Route path="/merchant/ledger" element={<Navigate to="/app/ledger" replace />} />
          <Route path="/merchant/claims" element={<Navigate to="/app/claims" replace />} />
          <Route path="/merchant/restart" element={<Navigate to="/app/restart" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ZeraProvider>
    </BrowserRouter>
  );
}
