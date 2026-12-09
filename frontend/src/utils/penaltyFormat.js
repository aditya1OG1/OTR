import { formatCharge } from "./format";

export function paise(rate) {
  if (!rate) return "Nil";
  const p = Math.round(rate * 100);
  return `${p} ${p === 1 ? "paisa" : "paise"} (₹${rate.toFixed(2)})`;
}

export function slabRange(slab) {
  return slab.to_otr ? `OTR ${slab.from_otr} – ${slab.to_otr}` : `OTR ≥ ${slab.from_otr}`;
}

export function memberCharge(e) {
  return e.chargeable ? formatCharge(e.low) : "Nil";
}

/** The free (nil) OTR range, e.g. "OTR ≤ 50" (MCX) or "OTR < 50" (NSE). */
export function freeRange(rules) {
  return `OTR ${rules.free_inclusive ? "≤" : "<"} ${rules.free_otr}`;
}

/** Rules for a member or charge, from the API's rules_by_exchange. */
export function rulesOf(rulesByExchange, item) {
  return (rulesByExchange || {})[item?.exchange || "MCX"];
}

/** Rules that look back over several trading days (NSE). */
export function hasHistory(rules) {
  return Boolean(rules && rules.window_days > 1);
}

/** "2 of 3 cooling-off days · 4 of 10 charged days (last 30 trading days, 12 with data)". */
export function historyText(history, rules) {
  if (!history || !hasHistory(rules)) return "";
  const parts = [
    `OTR ${rules.cooling_off_otr}+ on ${history.cooling_off_days} of ${rules.cooling_off_days} days`,
    `charged on ${history.penalised_days} days (suspension above ${rules.suspension_after})`,
  ];
  return `${parts.join(" · ")} · last ${rules.window_days} trading days, ${history.days_with_data} with a report`;
}

export function coolingOffText(rules) {
  if (hasHistory(rules)) {
    return `OTR ${rules.cooling_off_otr}+ on ${rules.cooling_off_days} of the last ${rules.window_days} trading days: ${rules.cooling_off_minutes}-minute cooling-off at next trading day open.`;
  }
  const min = rules.min_daily_orders ? ` with ${rules.min_daily_orders.toLocaleString("en-IN")}+ orders` : "";
  return `OTR ≥ ${rules.cooling_off_otr}${min}: ${rules.cooling_off_minutes}-minute cooling-off risk at next trading day open.`;
}

export function suspensionText(rules) {
  return `Charged on more than ${rules.suspension_after} of the last ${rules.window_days} trading days: proprietary trading suspended for the first hour of the next trading day.`;
}
