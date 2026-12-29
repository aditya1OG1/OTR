import { AlertTriangle, Clock, IndianRupee, Users } from "lucide-react";
import { formatRupees } from "../../utils/format";
import { formatCompact, formatDay, formatPercent, shownSnapshot } from "../../utils/peakFormat";
import Stat, { StatStrip } from "../common/Stat";

export default function PeakStats({ data }) {
  const { totals, snapshots, thresholds } = data;
  const last = shownSnapshot(data);
  const latest = last === snapshots[snapshots.length - 1];
  const share = totals.required > 0 ? totals.shortfall / totals.required : null;
  return (
    <StatStrip>
      <Stat icon={Clock} label="Margin as of" value={last ? `${last.time?.slice(0, 5)} · ${formatDay(data.day)}` : formatDay(data.day)}
        sub={`Snapshot ${last?.number ?? "—"} of ${snapshots.length}${latest ? "" : " (older file)"} · TM ${data.tm_id || "—"}`} />
      <Stat icon={AlertTriangle} label="Clients short now" tone={totals.alert_clients ? "critical" : totals.shortfall_clients ? "warning" : "normal"}
        dot={totals.alert_clients ? "critical" : totals.shortfall_clients ? "warning" : "normal"}
        value={`${totals.shortfall_clients} of ${totals.clients}`}
        sub={`${totals.alert_clients} over the ${formatCompact(thresholds.min_shortfall)} alert level`} />
      <Stat icon={IndianRupee} label="Shortfall now" tone={totals.shortfall ? "critical" : "normal"} value={formatRupees(totals.shortfall)}
        sub={`${formatPercent(share, 2)} of ${formatCompact(totals.required)} margin`} />
      <Stat icon={IndianRupee} label="Est. penalty (day)" tone={totals.penalty ? "warning" : "normal"} value={totals.penalty ? `≈ ${formatRupees(totals.penalty)}` : "Nil"}
        sub={totals.penalty ? `+ ${formatRupees(totals.gst)} GST · indicative` : "No shortfall at any snapshot"} />
    </StatStrip>
  );
}
