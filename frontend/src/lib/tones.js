/**
 * Tailwind classes per tone. Written out in full so Tailwind finds them.
 * Tones come from utils/format (statusTone, eventTone, deliveryTone).
 */
export const TONE_TEXT = {
  normal: "text-normal",
  caution: "text-caution",
  warning: "text-warning",
  critical: "text-critical",
  cooloff: "text-cooloff",
  info: "text-info",
  neutral: "text-muted-foreground",
};

export const TONE_BADGE = {
  normal: "bg-normal/12 text-normal border-normal/30",
  caution: "bg-caution/12 text-caution border-caution/30",
  warning: "bg-warning/12 text-warning border-warning/30",
  critical: "bg-critical/12 text-critical border-critical/30",
  cooloff: "bg-cooloff/14 text-cooloff border-cooloff/30",
  info: "bg-info/12 text-info border-info/30",
  neutral: "bg-neutral/12 text-neutral border-neutral/25",
};

export const TONE_ACCENT = {
  normal: "border-l-normal",
  caution: "border-l-caution",
  warning: "border-l-warning",
  critical: "border-l-critical",
  cooloff: "border-l-cooloff",
  info: "border-l-info",
  neutral: "border-l-neutral",
};

export const TONE_DOT = {
  normal: "bg-normal ring-3 ring-normal/15",
  warning: "bg-warning ring-3 ring-warning/15",
  critical: "bg-critical ring-3 ring-critical/15",
  neutral: "bg-neutral",
};

/** Left accent on a table row for traders in a raised status. */
export const STATUS_ROW = {
  CAUTION: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--caution)]",
  WARNING: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--warning)]",
  CRITICAL: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--critical)]",
  COOLING_OFF: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--cooloff)]",
};
