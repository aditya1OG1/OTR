import { CalendarClock, IndianRupee, ShieldAlert, Users } from "lucide-react";
import { formatCharge, formatShortDateTime } from "../../utils/format";
import Stat, { StatStrip } from "../common/Stat";

export default function PenaltyStats({ data, rules }) {
  const totals = data.totals;
  const min = rules.min_daily_orders ? ` and ${rules.min_daily_orders.toLocaleString("en-IN")}+ orders` : "";
  return (
    <StatStrip>
      <Stat icon={IndianRupee} label="Estimated total charge" value={totals.chargeable ? formatCharge(totals.low) : "Nil"}
        tone={totals.chargeable ? "critical" : undefined} sub={`Across ${totals.members} member${totals.members === 1 ? "" : "s"}`} />
      <Stat icon={Users} label="Members with a charge" value={`${totals.chargeable} of ${totals.members}`}
        sub={`OTR above ${rules.free_otr}${min}`} />
      <Stat icon={ShieldAlert} label="Cooling-off risk" value={totals.cooling_off} tone={totals.cooling_off ? "cooloff" : undefined}
        sub={`OTR ≥ ${rules.cooling_off_otr}${min.replace(" and", " with")}`} />
      <Stat icon={CalendarClock} label="Based on report" value={data.report?.file_name || "—"}
        sub={data.updated_at ? `Processed ${formatShortDateTime(data.updated_at)}` : "No report yet"} />
    </StatStrip>
  );
}
