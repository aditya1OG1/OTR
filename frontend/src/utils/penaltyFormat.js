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

/** The free (nil) OTR range, e.g. "OTR ≤ 50". */
export function freeRange(rules) {
  return `OTR ${rules.free_inclusive ? "≤" : "<"} ${rules.free_otr}`;
}

/** MCX charge rules from the penalty API response. */
export function mcxRules(data) {
  return data?.rules_by_exchange?.MCX || null;
}

export function coolingOffText(rules) {
  const min = rules.min_daily_orders ? ` with ${rules.min_daily_orders.toLocaleString("en-IN")}+ orders` : "";
  return `OTR ≥ ${rules.cooling_off_otr}${min}: ${rules.cooling_off_minutes}-minute cooling-off risk at next trading day open.`;
}
