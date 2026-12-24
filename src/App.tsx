import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WorkspaceProvider, useWorkspace } from './lib/workspaceContext';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  FeaturesPage,
  HomePage,
  PricingPage,
  SecurityPage,
  SolutionsPage,
} from './pages/PublicSite';
import { LoginPage, OnboardingWizardPage, RegisterCompanyPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { AssetsPage } from './pages/AssetsPage';
import { VulnerabilitiesPage } from './pages/VulnerabilitiesPage';
import { IncidentsPage, RisksPage } from './pages/RisksAndIncidents';
import { DocumentAssessmentPage } from './pages/DocumentAssessmentPage';
import { CompliancePage, RemediationPage } from './pages/ComplianceAndRemediation';
import { AdvisorPage, NotificationsPage, ReportsPage } from './pages/AdvisorAndReports';
import { EmployeesPage, ExcelImportPage } from './pages/EmployeesAndImport';
import {
  AuditLogsPage,
  BillingPage,
  CompanyProfilePage,
  IntegrationsPage,
  RolesPermissionsPage,
  SettingsPage,
} from './pages/RolesAndAdmin';
import { PlatformAdminPage } from './pages/PlatformAdminPage';

const queryClient = new QueryClient();

function ProtectedWorkspace({ children }: { children: React.ReactNode }) {
  const { workspace, authReady } = useWorkspace();
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060D1A] text-sm text-slate-400">
        Loading CyberShield…
      </div>
    );
  }
  if (!workspace) {
    return <Navigate to="/login" replace />;
  }
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Website */}
      <Route path="/" element={<HomePage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/solutions" element={<SolutionsPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/security" element={<SecurityPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterCompanyPage />} />

      {/* Separate Platform Super Admin Console */}
      <Route path="/platform-admin" element={<PlatformAdminPage />} />

      {/* Authenticated Multi-Tenant Workspace */}
      <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/app/onboarding" element={<ProtectedWorkspace><OnboardingWizardPage /></ProtectedWorkspace>} />
      <Route path="/app/dashboard" element={<ProtectedWorkspace><DashboardPage /></ProtectedWorkspace>} />
      <Route path="/app/assets" element={<ProtectedWorkspace><AssetsPage /></ProtectedWorkspace>} />
      <Route path="/app/vulnerabilities" element={<ProtectedWorkspace><VulnerabilitiesPage /></ProtectedWorkspace>} />
      <Route path="/app/risks" element={<ProtectedWorkspace><RisksPage /></ProtectedWorkspace>} />
      <Route path="/app/incidents" element={<ProtectedWorkspace><IncidentsPage /></ProtectedWorkspace>} />
      <Route path="/app/documents" element={<ProtectedWorkspace><DocumentAssessmentPage /></ProtectedWorkspace>} />
      <Route path="/app/compliance" element={<ProtectedWorkspace><CompliancePage /></ProtectedWorkspace>} />
      <Route path="/app/advisor" element={<ProtectedWorkspace><AdvisorPage /></ProtectedWorkspace>} />
      <Route path="/app/remediation" element={<ProtectedWorkspace><RemediationPage /></ProtectedWorkspace>} />
      <Route path="/app/reports" element={<ProtectedWorkspace><ReportsPage /></ProtectedWorkspace>} />
      <Route path="/app/notifications" element={<ProtectedWorkspace><NotificationsPage /></ProtectedWorkspace>} />

      {/* Administration */}
      <Route path="/app/admin/employees" element={<ProtectedWorkspace><EmployeesPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/import" element={<ProtectedWorkspace><ExcelImportPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/roles" element={<ProtectedWorkspace><RolesPermissionsPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/company" element={<ProtectedWorkspace><CompanyProfilePage /></ProtectedWorkspace>} />
      <Route path="/app/admin/integrations" element={<ProtectedWorkspace><IntegrationsPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/billing" element={<ProtectedWorkspace><BillingPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/audit" element={<ProtectedWorkspace><AuditLogsPage /></ProtectedWorkspace>} />
      <Route path="/app/admin/settings" element={<ProtectedWorkspace><SettingsPage /></ProtectedWorkspace>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WorkspaceProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </WorkspaceProvider>
    </QueryClientProvider>
  );
}
