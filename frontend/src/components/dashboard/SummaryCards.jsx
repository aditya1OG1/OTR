import { TONE_ACCENT, TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { bandRange, formatNumber } from "../../utils/format";

const CARDS = [
  { key: "total", label: "Total traders", tone: "neutral", filter: "" },
  { key: "normal", label: "Normal", tone: "normal", filter: "NORMAL" },
  { key: "caution", label: "Caution", tone: "caution", filter: "CAUTION" },
  { key: "warning", label: "Warning", tone: "warning", filter: "WARNING" },
  { key: "critical", label: "Critical", tone: "critical", filter: "CRITICAL" },
  { key: "cooling_off", label: "Cooling-off", tone: "cooloff", filter: "COOLING_OFF" },
];

export default function SummaryCards({ summary, thresholds, activeFilter, onSelect }) {
  return (
    <section aria-label="Status summary" className="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {CARDS.map((card) => {
        const active = activeFilter === card.filter;
        return (
          <button type="button" key={card.key} onClick={() => onSelect(card.filter)} aria-pressed={active}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-l-[3px] bg-card px-3.5 py-2.5 text-left shadow-sm transition-colors hover:bg-secondary",
              TONE_ACCENT[card.tone],
              active && "ring-1 ring-primary"
            )}>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{card.label}</span>
              <small className="truncate text-[11px] text-muted-foreground/70">{card.filter ? bandRange(card.filter, thresholds) : "In latest report"}</small>
            </span>
            <strong className={cn("text-2xl leading-none", card.tone !== "neutral" && TONE_TEXT[card.tone])}>
              {formatNumber(summary?.[card.key] ?? 0)}
            </strong>
          </button>
        );
      })}
    </section>
  );
}
