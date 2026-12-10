import { cn } from "@/lib/utils";
import { formatRelative } from "../../utils/format";
import { StatDot } from "../common/Stat";

const STEPS = [
  ["checking file is complete", "Checking"],
  ["downloading", "Downloading"],
  ["processing", "Processing"],
];

export default function ActivityBar({ current }) {
  if (!current) return null;
  const index = STEPS.findIndex(([stage]) => stage === current.stage);
  return (
    <div role="status" className="flex shrink-0 items-center gap-2.5 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 text-sm">
      <StatDot tone="normal" pulse />
      <span>Fetching <span className="font-mono text-xs text-white">{current.name}</span></span>
      <span className="text-xs text-muted-foreground">started {formatRelative(current.since)}</span>
      <span className="ml-auto hidden gap-1 md:flex">
        {STEPS.map(([stage, label], i) => (
          <span key={stage} className={cn("rounded-full px-2 py-0.5 text-[11px]",
            i < index ? "text-normal" : i === index ? "bg-primary text-white" : "bg-white/5 text-muted-foreground")}>{label}</span>
        ))}
      </span>
    </div>
  );
}
