import { ALL } from "../constants/exchanges";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** OTR bands for one exchange; for "All" only when every exchange uses the same bands. */
export function thresholdsFor(system, exchange) {
  const byExchange = system?.thresholds_by_exchange;
  if (!byExchange) return system?.thresholds;
  if (exchange && exchange !== ALL) return byExchange[exchange];
  const values = Object.values(byExchange);
  return values.every((t) => same(t, values[0])) ? values[0] : null;
}
