import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "../../utils/format";

export default function PageHeader({ title, subtitle, lastLoadedAt, onRefresh, children }) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold">{title}</h1>
        {subtitle && <div className="mt-0.5 text-sm text-muted-foreground">{subtitle}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {lastLoadedAt && <span className="text-xs text-muted-foreground">Refreshed {formatDateTime(lastLoadedAt)}</span>}
        {children}
        {onRefresh && <Button variant="outline" onClick={onRefresh}><RefreshCw />Refresh</Button>}
      </div>
    </header>
  );
}
