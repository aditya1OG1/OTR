import { cn } from "@/lib/utils";
import { TONE_BADGE } from "@/lib/tones";

export function Badge({ tone = "neutral", outline = false, className, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide whitespace-nowrap uppercase",
        TONE_BADGE[tone] || TONE_BADGE.neutral,
        outline && "bg-transparent",
        className
      )}
      {...props}
    />
  );
}
