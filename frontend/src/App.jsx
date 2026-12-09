import AppShell, { NAV_ITEMS } from "./components/layout/AppShell";
import OnHoldPage from "./components/layout/OnHoldPage";
import { ON_HOLD } from "./constants/exchanges";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ExchangeProvider, useExchange } from "./context/ExchangeContext";
import { useHashRoute } from "./hooks/useHashRoute";
import AlertsPage from "./pages/AlertsPage";
import ContactsPage from "./pages/ContactsPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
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
};

function Routes() {
  const { status } = useAuth();
  const { path } = useHashRoute();
  const { exchange } = useExchange();

  if (status === "loading") return <div className="splash">Loading…</div>;
  if (status !== "authenticated") return <LoginPage />;

  const Page = PAGES[path] || DashboardPage;
  const current = NAV_ITEMS.some((item) => item.path === path) ? path : "/";
  return (
    <AppShell currentPath={current}>
      {/* Keyed on the exchange so switching tabs reloads the page's data and clears its filters. */}
      {ON_HOLD.has(exchange) ? <OnHoldPage exchange={exchange} /> : <Page key={`${current}:${exchange}`} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ExchangeProvider>
        <Routes />
      </ExchangeProvider>
    </AuthProvider>
  );
}
