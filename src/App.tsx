import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PolicyHoldersPage } from './pages/PolicyHoldersPage';
import { PolicyHolderDetailPage } from './pages/PolicyHolderDetailPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { PremiumsPage } from './pages/PremiumsPage';
import { RenewalsPage } from './pages/RenewalsPage';
import { ClaimsPage } from './pages/ClaimsPage';
import { CommunicationsPage } from './pages/CommunicationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AccessDenied } from './components/ui/AccessDenied';
import { ToastContainer } from './components/ui/ToastContainer';

function PolicyProRouter() {
  const { currentUser, activeRoute, canAccess } = useApp();

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage />;
      case 'holders':
        return <PolicyHoldersPage />;
      case 'holder-detail':
        return <PolicyHolderDetailPage />;
      case 'policies':
        return <PoliciesPage />;
      case 'premiums':
        return <PremiumsPage />;
      case 'renewals':
        return <RenewalsPage />;
      case 'claims':
        return canAccess('claims') ? (
          <ClaimsPage />
        ) : (
          <AccessDenied moduleName="Claim Processing" requiredRoles="Admin or Manager" />
        );
      case 'communications':
        return <CommunicationsPage />;
      case 'reports':
        return canAccess('reports') ? (
          <ReportsPage />
        ) : (
          <AccessDenied moduleName="Reports & Analytics" requiredRoles="Admin or Manager" />
        );
      case 'settings':
        return canAccess('settings') ? (
          <SettingsPage />
        ) : (
          <AccessDenied moduleName="Settings & Data Backup" requiredRoles="Admin" />
        );
      default:
        return <DashboardPage />;
    }
  };

  return <AppLayout>{renderPage()}</AppLayout>;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <PolicyProRouter />
          <ToastContainer />
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
