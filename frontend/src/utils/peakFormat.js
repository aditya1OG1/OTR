import { formatRupees } from "./format";

export const PEAK_EVENTS = [
  ["", "All events"], ["PM_SHORTFALL", "Shortfall"], ["PM_INCREASED", "Shortfall increased"], ["PM_CLEARED", "Cleared"],
];

const EVENT_LABEL = Object.fromEntries(PEAK_EVENTS.filter(([v]) => v));
const EVENT_TONE = { PM_SHORTFALL: "critical", PM_INCREASED: "warning", PM_CLEARED: "normal" };

export const peakEventLabel = (type) => EVENT_LABEL[type] || type;
export const peakEventTone = (type) => EVENT_TONE[type] || "neutral";

/** Tone for a client's shortfall: over the alert threshold, any shortfall, or covered. */
export function shortfallTone(shortfall, overThreshold) {
  if (overThreshold) return "critical";
  return shortfall > 0 ? "warning" : "normal";
}

/** Rupees without paise, Indian grouping: ₹9,00,020. */
export function formatAmount(value) {
  if (value == null) return "—";
  return `₹${Math.round(Number(value)).toLocaleString("en-IN")}`;
}

/** Compact rupees: ₹9.00 L, ₹2.27 Cr. */
export function formatCompact(value) {
  if (value == null) return "—";
  const n = Number(value);
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return formatAmount(n);
}

export function formatPercent(value, digits = 1) {
  return value == null ? "—" : `${(Number(value) * 100).toFixed(digits)}%`;
}

export function shareOf(shortfall, required) {
  return required > 0 ? shortfall / required : null;
}

/** "2026-12-18" -> "18 Dec 2026". */
export function formatDay(day) {
  if (!day) return "—";
  const date = new Date(`${day}T00:00:00`);
  return Number.isNaN(date.getTime()) ? day : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** "Snapshot 8 · 23:02 on 18 Dec 2026". */
export function snapshotText(day, snapshot) {
  if (!snapshot) return formatDay(day);
  const time = (snapshot.time || snapshot.snapshot_time || "").slice(0, 5);
  const number = snapshot.number ?? snapshot.snapshot_no;
  return `Snapshot ${number ?? "?"} · ${time} on ${formatDay(day)}`;
}

export function formatPenalty(estimate) {
  if (!estimate || !estimate.penalty) return "Nil";
  return `≈ ${formatRupees(estimate.penalty)}`;
}

export const clientName = (row) => row.name || row.user_name || (row.own ? "Own account (pro)" : null);

/** The snapshot the overview is showing (data.snapshot), falling back to the day's newest. */
export function shownSnapshot(data) {
  const list = data?.snapshots || [];
  return list.find((s) => s.number === data?.snapshot) || list[list.length - 1];
}
