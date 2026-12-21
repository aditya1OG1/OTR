import { Card } from "@/components/ui/card";
import { formatPercent } from "../../utils/peakFormat";

/** The penalty slabs used for the estimate. */
export default function PeakRules({ rules }) {
  return (
    <Card className="shrink-0 px-4 py-3 text-sm">
      <div className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">How the estimate is worked out</div>
      <ul className="m-0 grid gap-1.5 pl-0 md:grid-cols-3">
        {rules.slabs.map((s) => (
          <li key={s.rate} className="flex list-none items-baseline gap-2 rounded-md border bg-secondary px-3 py-2">
            <strong className="shrink-0 text-base text-foreground tabular-nums">{formatPercent(s.rate, 1)}</strong>
            <span className="text-xs text-muted-foreground">{s.condition}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 mb-0 text-xs text-muted-foreground">
        {rules.basis} GST at {formatPercent(rules.gst_rate, 0)} is added. {rules.disclaimer}
      </p>
    </Card>
  );
}
