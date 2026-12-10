import { Bell, FileText, IndianRupee, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "../../context/AuthContext";

export const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/alerts", label: "Alerts", icon: Bell },
  { path: "/penalty", label: "Penalty", icon: IndianRupee },
  { path: "/contacts", label: "Traders & Contacts", icon: Users },
  { path: "/reports", label: "Reports", icon: FileText },
  { path: "/system", label: "System", icon: Settings },
];

/** Pages whose main table fills the window height and scrolls inside. */
const FIXED_HEIGHT_PAGES = new Set(["/", "/alerts", "/penalty", "/reports"]);

export function Brand({ subtitle = "MCX" }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-[11px] font-extrabold tracking-wide text-white">
        OTR
      </span>
      <div className="leading-tight">
        <strong className="block text-sm text-foreground">OTR Monitor</strong>
        <small className="text-xs text-muted-foreground">{subtitle}</small>
      </div>
    </div>
  );
}

export default function AppShell({ currentPath, children }) {
  const { user, logout } = useAuth();
  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[216px_1fr]">
      <aside className="flex flex-wrap items-center gap-3 border-b bg-sidebar px-3 py-3 text-sidebar-foreground md:sticky md:top-0 md:h-screen md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0">
        <div className="px-1.5 md:mb-4"><Brand subtitle="MCX · Risk Management" /></div>
        <nav className="order-3 flex w-full flex-wrap gap-0.5 md:order-none md:flex-col">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
            <a key={path} href={`#${path}`} aria-current={currentPath === path ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium no-underline transition-colors hover:bg-white/5 hover:text-white",
                currentPath === path ? "bg-primary/15 text-white" : "text-sidebar-foreground"
              )}>
              <Icon className={cn("size-4", currentPath === path && "text-primary")} />
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center justify-between gap-2 md:mt-auto md:ml-0 md:border-t md:px-1.5 md:pt-3">
          <span className="truncate text-sm text-foreground" title="Signed in user">{user}</span>
          <Button variant="ghost" size="sm" onClick={logout}><LogOut />Sign out</Button>
        </div>
      </aside>
      <main className={cn("flex min-w-0 flex-col gap-3 px-5 pt-4 pb-6", FIXED_HEIGHT_PAGES.has(currentPath) && "md:h-screen md:overflow-auto")}>
        {children}
      </main>
    </div>
  );
}
