import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ZeraProvider } from "./context/ZeraContext";
import { CertificatePage } from "./pages/CertificatePage";
import { CoverConsentPage } from "./pages/CoverConsentPage";
import { EconomicsPage } from "./pages/EconomicsPage";
import { GovernancePage } from "./pages/GovernancePage";
import { GrievancePage } from "./pages/GrievancePage";
import { InsurerDeskPage } from "./pages/InsurerDeskPage";
import { LedgerPage } from "./pages/LedgerPage";
import { MerchantHomePage } from "./pages/MerchantHomePage";
import { OpsPortfolioPage } from "./pages/OpsPortfolioPage";
import { OverviewPage } from "./pages/OverviewPage";
import { PassportPage } from "./pages/PassportPage";
import { PilotPage } from "./pages/PilotPage";
import { PrivacyRightsPage } from "./pages/PrivacyRightsPage";
import { RestartPage } from "./pages/RestartPage";
import { VoiceClaimPage } from "./pages/VoiceClaimPage";

export default function App() {
  return (
    <BrowserRouter>
      <ZeraProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/merchant" element={<MerchantHomePage />} />
            <Route path="/merchant/passport" element={<PassportPage />} />
            <Route path="/merchant/certificate" element={<CertificatePage />} />
            <Route path="/merchant/cover" element={<CoverConsentPage />} />
            <Route path="/merchant/ledger" element={<LedgerPage />} />
            <Route path="/merchant/claims" element={<VoiceClaimPage />} />
            <Route path="/merchant/restart" element={<RestartPage />} />
            <Route path="/insurer" element={<InsurerDeskPage />} />
            <Route path="/console/portfolio" element={<OpsPortfolioPage />} />
            <Route path="/console/economics" element={<EconomicsPage />} />
            <Route path="/console/pilot" element={<PilotPage />} />
            <Route path="/console/governance" element={<GovernancePage />} />
            <Route path="/help/grievance" element={<GrievancePage />} />
            <Route path="/help/privacy" element={<PrivacyRightsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </ZeraProvider>
    </BrowserRouter>
  );
}
