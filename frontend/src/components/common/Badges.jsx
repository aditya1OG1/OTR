import { Badge } from "@/components/ui/badge";
import { TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { deliveryTone, eventTone, formatOtr, statusLabel, statusTone } from "@/utils/format";

export function StatusBadge({ status }) {
  return <Badge tone={statusTone(status)}>{statusLabel(status) || "UNKNOWN"}</Badge>;
}

export function EventBadge({ eventType }) {
  return <Badge tone={eventTone(eventType)} outline>{statusLabel(eventType)}</Badge>;
}

/** An OTR figure coloured by its status. */
export function OtrValue({ value, status, className }) {
  return <span data-otr className={cn("font-bold tabular-nums", TONE_TEXT[statusTone(status)], className)}>{formatOtr(value)}</span>;
}

const CHANNEL_LABEL = { email: "Email", telegram: "Telegram" };
const AUDIENCE_LABEL = { trader: "Trader", rms: "RMS" };
const PEAK_AUDIENCE_LABEL = { trader: "Client", rms: "RMS" };

/** One delivery; `peak` labels the trader audience as the client. */
export function DeliveryChip({ delivery, peak = false }) {
  const audience = (peak ? PEAK_AUDIENCE_LABEL : AUDIENCE_LABEL)[delivery.audience] || delivery.audience;
  const label = `${CHANNEL_LABEL[delivery.channel] || delivery.channel} · ${audience}`;
  const title = [
    `Status: ${delivery.status}`,
    delivery.attempts ? `Attempts: ${delivery.attempts}` : null,
    delivery.target ? `Target: ${delivery.target}` : null,
    delivery.last_error ? `Note: ${delivery.last_error}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <Badge data-chip tone={deliveryTone(delivery.status)} className="text-[11px] font-medium tracking-normal normal-case" title={title}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}: {delivery.status}
    </Badge>
  );
}
