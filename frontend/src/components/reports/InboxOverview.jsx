import { formatRelative, formatShortDateTime } from "../../utils/format";
import Stat from "../common/Stat";

/** Reports saved into the inbox folder (e.g. downloaded from the NSE portal) are picked up by the worker. */
export default function InboxOverview({ inbox, running, exchange }) {
  if (!inbox) return null;
  const tone = inbox.last_status === "processed" ? "normal" : inbox.last_status ? "critical" : undefined;
  return (
    <div className="stat-strip">
      <Stat label="Inbox folder" dot={running ? "normal" : "critical"} value={<span className="mono">{inbox.path}</span>}
        sub={running ? `Checked every ${inbox.poll_seconds} s · save ${exchange} reports here` : "Worker not running"} />
      <Stat label="Last check" value={inbox.last_scan_at ? formatRelative(inbox.last_scan_at) : "Never"}
        sub={inbox.waiting ? `${inbox.waiting} file(s) waiting to finish copying` : "Nothing waiting"} />
      <Stat label="Last file" dot={tone} value={inbox.last_file || "—"}
        sub={inbox.last_processed_at
          ? `${inbox.last_exchange || "Unknown"} · ${inbox.last_status} · ${formatShortDateTime(inbox.last_processed_at)}`
          : "No file picked up yet"} />
    </div>
  );
}
