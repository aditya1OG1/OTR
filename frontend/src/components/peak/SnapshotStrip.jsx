import { cn } from "@/lib/utils";
import { formatCompact } from "../../utils/peakFormat";

/** The day's snapshots as compact one-line chips; the newest is highlighted. */
export default function SnapshotStrip({ snapshots }) {
  if (!snapshots.length) return null;
  const last = snapshots.length - 1;
  return (
    <div role="list" aria-label="Snapshots" className="flex max-w-full items-center gap-1.5 overflow-x-auto">
      {snapshots.map((s, i) => (
        <div key={`${s.number}-${s.time}`} role="listitem" data-snapshot={s.number}
          title={`${s.file_name}${i === last ? " (latest)" : ""}`}
          className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs whitespace-nowrap",
            i === last ? "border-primary/60 bg-primary/10" : "bg-secondary")}>
          <span className="font-semibold text-foreground">#{s.number} · {s.time?.slice(0, 5)}</span>
          <span className={s.shortfall_clients ? "text-warning" : "text-normal"}>
            {s.shortfall_clients ? `${s.shortfall_clients} short · ${formatCompact(s.shortfall)}` : "none short"}
          </span>
          {i === last && <span className="text-[10px] font-bold text-primary uppercase">Latest</span>}
        </div>
      ))}
    </div>
  );
}
