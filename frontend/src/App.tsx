import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RoleProvider } from "@/hooks/useRole";
import { AppLayout } from "@/layouts/AppLayout";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { AssistantPage } from "@/pages/AssistantPage";
import { CertificationNavigatorPage } from "@/pages/CertificationNavigatorPage";
import { ConsumerAssistancePage } from "@/pages/ConsumerAssistancePage";
import { HomeDashboardPage } from "@/pages/HomeDashboardPage";
import { LaboratoryFinderPage } from "@/pages/LaboratoryFinderPage";
import { StandardsExplorerPage } from "@/pages/StandardsExplorerPage";

export function App() {
  return (
    <RoleProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomeDashboardPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/standards" element={<StandardsExplorerPage />} />
            <Route path="/certification" element={<CertificationNavigatorPage />} />
            <Route path="/laboratories" element={<LaboratoryFinderPage />} />
            <Route path="/consumer" element={<ConsumerAssistancePage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </RoleProvider>
  );
}

export default App;
