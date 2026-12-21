import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "../../utils/format";

/** One compact row: title and subtitle on the left, actions on the right. */
export default function PageHeader({ title, subtitle, lastLoadedAt, onRefresh, children }) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h1 className="text-lg leading-tight font-semibold tracking-tight text-white">{title}</h1>
        {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {lastLoadedAt && (
          <span className="hidden text-xs text-muted-foreground xl:inline" title={`Updated ${formatDateTime(lastLoadedAt)}`}>
            Updated {formatDateTime(lastLoadedAt).split(", ").pop()}
          </span>
        )}
        {children}
        {onRefresh && (
          <Button variant="outline" size="icon" aria-label="Refresh" title="Refresh" onClick={onRefresh}><RefreshCw /></Button>
        )}
      </div>
    </header>
  );
}
