import { createContext, useContext, useState } from "react";
import { BarChart3, Bell, BellRing, FileSpreadsheet, FileText, Gauge, IndianRupee, KeyRound, LayoutDashboard, LogOut, Receipt, Settings, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "../../context/AuthContext";
import Brand from "./Brand";
import ChangePasswordModal from "./ChangePasswordModal";

/** The two monitoring sections; the switch at the top of the sidebar picks one. */
export const SECTIONS = [
  {
    id: "otr",
    label: "OTR",
    title: "Order-to-Trade Ratio",
    icon: BarChart3,
    items: [
      { path: "/", label: "Dashboard", icon: LayoutDashboard },
      { path: "/alerts", label: "Alerts", icon: Bell },
      { path: "/penalty", label: "Penalty", icon: IndianRupee },
      { path: "/contacts", label: "Traders & Contacts", icon: Users },
      { path: "/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    id: "peak",
    label: "Peak Margin",
    title: "Peak Margin",
    icon: Gauge,
    items: [
      { path: "/peak", label: "Overview", icon: Gauge },
      { path: "/peak/alerts", label: "Alerts", icon: BellRing },
      { path: "/peak/penalty", label: "Penalty", icon: Receipt },
      { path: "/peak/clients", label: "Clients & Contacts", icon: UserRound },
      { path: "/peak/reports", label: "Reports", icon: FileSpreadsheet },
    ],
  },
];

const SHARED_ITEMS = [{ path: "/system", label: "System", icon: Settings }];
const SECTION_KEY = "otr.section";

export const NAV_ITEMS = [...SECTIONS.flatMap((section) => section.items), ...SHARED_ITEMS];

/** Section of a page; shared pages (System) keep the section last used. */
function sectionFor(path) {
  const own = SECTIONS.find((section) => section.items.some((item) => item.path === path));
  if (own) {
    window.sessionStorage.setItem(SECTION_KEY, own.id);
    return own;
  }
  return SECTIONS.find((section) => section.id === window.sessionStorage.getItem(SECTION_KEY)) || SECTIONS[0];
}

const SectionContext = createContext(null);

/** The section the current page belongs to (for page headers). */
export const useSection = () => useContext(SectionContext);

function SectionSwitch({ active }) {
  return (
    <div role="tablist" aria-label="Section" className="grid w-full grid-cols-2 gap-1 rounded-xl border bg-black/25 p-1">
      {SECTIONS.map((section) => {
        const selected = section.id === active.id;
        const Icon = section.icon;
        return (
          <a key={section.id} role="tab" aria-selected={selected} href={`#${section.items[0].path}`}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-semibold whitespace-nowrap no-underline transition-all",
              selected
                ? "bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-md shadow-blue-950/50"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}>
            <Icon className="size-3.5" />
            {section.label}
          </a>
        );
      })}
    </div>
  );
}

/** Pages whose main table fills the window height and scrolls inside. */
const FIXED_HEIGHT_PAGES = new Set(["/", "/alerts", "/penalty", "/reports", "/peak", "/peak/alerts", "/peak/penalty", "/peak/reports"]);

function NavLink({ path, label, icon: Icon, current }) {
  return (
    <a href={`#${path}`} aria-current={current ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors",
        current
          ? "bg-primary/12 text-white before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-primary"
          : "text-sidebar-foreground hover:bg-white/5 hover:text-white"
      )}>
      <Icon className={cn("size-4", current ? "text-primary" : "text-muted-foreground")} />
      {label}
    </a>
  );
}

function UserBadge({ user, onLogout }) {
  const [changing, setChanging] = useState(false);
  return (
    <div className="ml-auto flex items-center gap-2 md:mt-auto md:ml-0 md:rounded-xl md:border md:bg-black/20 md:p-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-600 to-slate-700 text-xs font-bold text-white uppercase">
        {(user || "?").slice(0, 2)}
      </span>
      <div className="hidden min-w-0 flex-1 leading-tight md:block">
        <div className="truncate text-sm font-medium text-foreground" title="Signed in user">{user}</div>
        <div className="text-[11px] text-muted-foreground">RMS</div>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label="Change password" title="Change password" onClick={() => setChanging(true)}><KeyRound /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Sign out" title="Sign out" onClick={onLogout}><LogOut /></Button>
      {changing && <ChangePasswordModal onClose={() => setChanging(false)} />}
    </div>
  );
}

export default function AppShell({ currentPath, children }) {
  const { user, logout } = useAuth();
  const section = sectionFor(currentPath);
  return (
    <SectionContext.Provider value={section}>
      <div className="grid min-h-screen grid-cols-1 md:grid-cols-[232px_1fr]">
        <aside className="flex flex-wrap items-center gap-3 border-b bg-sidebar px-3 py-3 text-sidebar-foreground md:sticky md:top-0 md:h-screen md:flex-col md:flex-nowrap md:items-stretch md:gap-0 md:border-r md:border-b-0 md:px-3 md:py-4">
          <div className="px-1 md:mb-5"><Brand /></div>
          <div className="order-2 w-full md:order-none md:mb-4"><SectionSwitch active={section} /></div>
          <nav aria-label={section.label} className="order-3 flex w-full flex-wrap gap-0.5 md:order-none md:flex-col md:gap-1">
            <span className="hidden px-3 pb-1 text-[10.5px] font-bold tracking-widest text-muted-foreground/80 uppercase md:block">{section.title}</span>
            {section.items.map((item) => <NavLink key={item.path} {...item} current={currentPath === item.path} />)}
            <div className="my-2 hidden border-t md:block" />
            {SHARED_ITEMS.map((item) => <NavLink key={item.path} {...item} current={currentPath === item.path} />)}
          </nav>
          <UserBadge user={user} onLogout={logout} />
        </aside>
        <main className={cn(
          "flex min-w-0 flex-col gap-3 bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgba(59,130,246,0.09),transparent)] px-5 pt-3 pb-5",
          FIXED_HEIGHT_PAGES.has(currentPath) && "md:h-screen md:overflow-auto"
        )}>
          {children}
        </main>
      </div>
    </SectionContext.Provider>
  );
}
