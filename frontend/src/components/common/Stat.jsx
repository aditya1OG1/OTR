import { Card } from "@/components/ui/card";
import { TONE_DOT, TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";

export function StatDot({ tone, pulse }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", TONE_DOT[tone] || TONE_DOT.neutral, pulse && "animate-pulse-dot")} />;
}

export default function Stat({ label, value, sub, dot, tone, icon: Icon }) {
  return (
    <Card role="group" aria-label={label} className="flex min-w-0 flex-col gap-1 px-4 py-3">
      <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
        {Icon && <Icon className="size-3.5" />}
        {label}
      </span>
      <span className={cn("flex min-w-0 items-center gap-2 text-[15px] font-semibold", TONE_TEXT[tone])}>
        {dot && <StatDot tone={dot} />}
        <span className="truncate">{value}</span>
      </span>
      {sub && <span className="truncate text-xs text-muted-foreground" title={typeof sub === "string" ? sub : undefined}>{sub}</span>}
    </Card>
  );
}

export function StatStrip({ children, className }) {
  return <div className={cn("grid shrink-0 grid-cols-2 gap-3 xl:grid-cols-4", className)}>{children}</div>;
}
