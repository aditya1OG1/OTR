import { Activity } from "lucide-react";
import { cn } from "@/lib/utils";

export const APP_NAME = "MCX Monitoring Utility";

/** Logo tile and product name. */
export default function Brand({ subtitle = "MCX · OTR & Peak Margin", large = false }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-900/40 ring-1 ring-white/15",
        large ? "size-11" : "size-9"
      )}>
        <Activity className={large ? "size-6" : "size-5"} strokeWidth={2.4} />
      </span>
      <div className="min-w-0 leading-tight">
        <strong className={cn("block font-semibold tracking-tight text-white", large ? "text-lg" : "text-[15px]")}>Monitoring Utility</strong>
        <small className="block truncate text-xs text-muted-foreground">{subtitle}</small>
      </div>
    </div>
  );
}
