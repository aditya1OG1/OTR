import { deliveryTone, eventTone, statusLabel, statusTone } from "../../utils/format";

export function StatusBadge({ status }) {
  return <span className={`badge ${statusTone(status)}`}>{statusLabel(status) || "UNKNOWN"}</span>;
}

export function EventBadge({ eventType }) {
  return <span className={`badge outline ${eventTone(eventType)}`}>{statusLabel(eventType)}</span>;
}

const CHANNEL_LABEL = { email: "Email", telegram: "Telegram" };
const AUDIENCE_LABEL = { trader: "Trader", rms: "RMS" };

export function DeliveryChip({ delivery }) {
  const label = `${CHANNEL_LABEL[delivery.channel] || delivery.channel} · ${AUDIENCE_LABEL[delivery.audience] || delivery.audience}`;
  const title = [
    `Status: ${delivery.status}`,
    delivery.attempts ? `Attempts: ${delivery.attempts}` : null,
    delivery.target ? `Target: ${delivery.target}` : null,
    delivery.last_error ? `Note: ${delivery.last_error}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <span className={`chip ${deliveryTone(delivery.status)}`} title={title}>
      <span className="dot" />
      {label}: {delivery.status}
    </span>
  );
}
