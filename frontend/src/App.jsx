import { TooltipProvider } from "@/components/ui/tooltip";
import AppShell, { NAV_ITEMS } from "./components/layout/AppShell";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useHashRoute } from "./hooks/useHashRoute";
import AlertsPage from "./pages/AlertsPage";
import ContactsPage from "./pages/ContactsPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import PeakAlertsPage from "./pages/PeakAlertsPage";
import PeakContactsPage from "./pages/PeakContactsPage";
import PeakPage from "./pages/PeakPage";
import PeakPenaltyPage from "./pages/PeakPenaltyPage";
import PeakReportsPage from "./pages/PeakReportsPage";
import PenaltyPage from "./pages/PenaltyPage";
import ReportsPage from "./pages/ReportsPage";
import SystemPage from "./pages/SystemPage";

const PAGES = {
  "/": DashboardPage,
  "/alerts": AlertsPage,
  "/contacts": ContactsPage,
  "/penalty": PenaltyPage,
  "/reports": ReportsPage,
  "/system": SystemPage,
  "/peak": PeakPage,
  "/peak/alerts": PeakAlertsPage,
  "/peak/penalty": PeakPenaltyPage,
  "/peak/clients": PeakContactsPage,
  "/peak/reports": PeakReportsPage,
};

function Routes() {
  const { status } = useAuth();
  const { path } = useHashRoute();

  if (status === "loading") return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading…</div>;
  if (status !== "authenticated") return <LoginPage />;

  const Page = PAGES[path] || DashboardPage;
  const current = NAV_ITEMS.some((item) => item.path === path) ? path : "/";
  return (
    <AppShell currentPath={current}>
      <Page key={current} />
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TooltipProvider delayDuration={200}>
        <Routes />
      </TooltipProvider>
    </AuthProvider>
  );
}
