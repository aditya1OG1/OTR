import { formatCharge, formatShortDateTime } from "../../utils/format";
import { hasHistory } from "../../utils/penaltyFormat";
import Stat from "../common/Stat";

function chargeRule(rules) {
  if (rules.length !== 1) return "OTR above the free level of each exchange";
  const r = rules[0];
  const min = r.min_daily_orders ? ` and ${r.min_daily_orders.toLocaleString("en-IN")}+ orders` : "";
  return `${r.free_inclusive ? `OTR above ${r.free_otr}` : `OTR ${r.free_otr} or more`}${min}`;
}

function coolingRule(rules) {
  if (rules.length !== 1) return "Per each exchange's rule";
  const r = rules[0];
  return hasHistory(r)
    ? `OTR ${r.cooling_off_otr}+ on ${r.cooling_off_days} of ${r.window_days} trading days`
    : `OTR ≥ ${r.cooling_off_otr}${r.min_daily_orders ? ` with ${r.min_daily_orders.toLocaleString("en-IN")}+ orders` : ""}`;
}

export default function PenaltyStats({ data }) {
  const totals = data.totals;
  const rules = Object.values(data.rules_by_exchange || {});
  const suspension = rules.find((r) => r.suspension_after != null);
  return (
    <div className={`stat-strip${suspension ? " five" : ""}`}>
      <Stat label="Estimated total charge" value={totals.chargeable ? formatCharge(totals.low) : "Nil"}
        tone={totals.chargeable ? "critical" : undefined} sub={`Across ${totals.members} member${totals.members === 1 ? "" : "s"}`} />
      <Stat label="Members with a charge" value={`${totals.chargeable} of ${totals.members}`} sub={chargeRule(rules)} />
      <Stat label="Cooling-off risk" value={totals.cooling_off} tone={totals.cooling_off ? "cooloff" : undefined} sub={coolingRule(rules)} />
      {suspension && (
        <Stat label="Suspension risk" value={totals.suspension_risk || 0} tone={totals.suspension_risk ? "critical" : undefined}
          sub={`Charged on more than ${suspension.suspension_after} of ${suspension.window_days} trading days`} />
      )}
      <Stat label="Based on report" value={data.report?.file_name || "—"}
        sub={data.updated_at ? `Processed ${formatShortDateTime(data.updated_at)}` : "No report yet"} />
    </div>
  );
}
