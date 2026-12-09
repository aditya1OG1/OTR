import { useAuth } from "../../context/AuthContext";
import ExchangeTabs from "./ExchangeTabs";

export const NAV_ITEMS = [
  { path: "/", label: "Dashboard" },
  { path: "/alerts", label: "Alerts" },
  { path: "/penalty", label: "Penalty" },
  { path: "/contacts", label: "Traders & Contacts" },
  { path: "/reports", label: "Reports" },
  { path: "/system", label: "System" },
];

const FIXED_HEIGHT_PAGES = new Set(["/", "/alerts", "/penalty", "/reports"]);

export default function AppShell({ currentPath, children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">OTR</span>
          <div>
            <strong>OTR Monitor</strong>
            <small>MCX · NSE · BSE</small>
          </div>
        </div>
        <nav className="nav">
          {NAV_ITEMS.map((item) => (
            <a key={item.path} href={`#${item.path}`} className={currentPath === item.path ? "active" : ""}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="user-pill" title="Signed in user">
            {user}
          </span>
          <button type="button" className="button ghost small" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className={FIXED_HEIGHT_PAGES.has(currentPath) ? "content fixed" : "content"}>
        <ExchangeTabs />
        {children}
      </main>
    </div>
  );
}
