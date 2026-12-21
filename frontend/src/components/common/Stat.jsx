import { Card } from "@/components/ui/card";
import { TONE_DOT, TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";

export function StatDot({ tone, pulse }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", TONE_DOT[tone] || TONE_DOT.neutral, pulse && "animate-pulse-dot")} />;
}

const ICON_TILE = {
  normal: "bg-normal/12 text-normal",
  caution: "bg-caution/12 text-caution",
  warning: "bg-warning/12 text-warning",
  critical: "bg-critical/12 text-critical",
  info: "bg-info/12 text-info",
};

export default function Stat({ label, value, sub, dot, tone, icon: Icon }) {
  return (
    <Card role="group" aria-label={label} className="flex min-w-0 items-start gap-3 bg-gradient-to-b from-white/[0.03] to-transparent px-4 py-3.5">
      {Icon && (
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", ICON_TILE[tone] || "bg-primary/12 text-primary")}>
          <Icon className="size-[18px]" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{label}</span>
        <span className={cn("flex min-w-0 items-center gap-2 text-lg leading-snug font-semibold tracking-tight text-white", TONE_TEXT[tone])}>
          {dot && <StatDot tone={dot} />}
          <span className="truncate">{value}</span>
        </span>
        {sub && <span className="truncate text-xs text-muted-foreground" title={typeof sub === "string" ? sub : undefined}>{sub}</span>}
      </div>
    </Card>
  );
}

export function StatStrip({ children, className }) {
  return <div className={cn("grid shrink-0 grid-cols-2 gap-3 xl:grid-cols-4", className)}>{children}</div>;
}
