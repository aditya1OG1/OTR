const numberFormat = new Intl.NumberFormat("en-IN");
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function formatNumber(value) {
  return value === null || value === undefined || value === "" ? "—" : numberFormat.format(Number(value));
}

const rupeeFormat = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatRupees(value) {
  return value === null || value === undefined ? "—" : `₹${rupeeFormat.format(Number(value))}`;
}

/** A single charge estimate: "≈ ₹75.00", or "Nil". */
export function formatCharge(value) {
  if (value == null) return "—";
  return value ? `≈ ${formatRupees(value)}` : "Nil";
}

export function formatOtr(value) {
  return value === null || value === undefined ? "—" : Number(value).toFixed(2);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : dateTimeFormat.format(date);
}

export function formatRelative(value) {
  if (!value) return "never";
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (Number.isNaN(seconds)) return "—";
  if (seconds < 60) return `${Math.max(seconds, 0)}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86400)}d ago`;
}

export function formatBytes(value) {
  if (!value && value !== 0) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function statusTone(status) {
  return { NORMAL: "normal", CAUTION: "caution", WARNING: "warning", CRITICAL: "critical", COOLING_OFF: "cooloff" }[status] || "neutral";
}

export function eventTone(eventType) {
  return { CAUTION: "caution", WARNING: "warning", CRITICAL: "critical", COOLING_OFF: "cooloff", RISING: "warning", STILL_HIGH: "warning", DOWNGRADE: "info", RECOVERY: "normal" }[eventType] || "neutral";
}

export const STATUS_ORDER = ["NORMAL", "CAUTION", "WARNING", "CRITICAL", "COOLING_OFF"];

export function statusLabel(value) {
  return value === "COOLING_OFF" ? "COOLING-OFF" : value;
}

export function bandRange(status, thresholds) {
  if (!thresholds) return "";
  const t = thresholds;
  return {
    NORMAL: `OTR < ${t.caution_min}`,
    CAUTION: `${t.caution_min} – ${t.warning_min}`,
    WARNING: `${t.warning_min} – ${t.critical_gt}`,
    CRITICAL: `${t.critical_gt} – ${t.cooling_off_min}`,
    COOLING_OFF: `OTR ≥ ${t.cooling_off_min}`,
  }[status] || "";
}

export function deliveryTone(status) {
  return { sent: "normal", pending: "info", failed: "critical", skipped: "neutral", disabled: "neutral" }[status] || "neutral";
}

const shortDateTimeFormat = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatShortDateTime(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : shortDateTimeFormat.format(date);
}

export function formatUntil(value) {
  if (!value) return "—";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  if (Number.isNaN(seconds)) return "—";
  if (seconds <= 0) return "due now";
  if (seconds < 60) return `in ${seconds}s`;
  return `in ${Math.round(seconds / 60)}m`;
}

/** MCX OTR bands from the system status. */
export function mcxThresholds(system) {
  return system?.thresholds_by_exchange?.MCX || system?.thresholds || null;
}
