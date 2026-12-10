import { CalendarClock, Clock, FileText, Server } from "lucide-react";
import { formatRelative, formatShortDateTime, formatUntil } from "../../utils/format";
import Stat, { StatStrip } from "../common/Stat";

function nextCheckAt(fetch) {
  if (!fetch.last_poll_at || !fetch.poll_seconds) return null;
  return new Date(new Date(fetch.last_poll_at).getTime() + fetch.poll_seconds * 1000);
}

export default function FetchOverview({ fetch }) {
  const latest = fetch.remote_latest?.[0];
  const next = nextCheckAt(fetch);
  const connectionDot = !fetch.configured ? "warning" : fetch.running ? "normal" : "critical";
  const lastTone = fetch.last_poll_status === "error" ? "critical" : "normal";

  return (
    <StatStrip>
      <Stat icon={Server} label="Connection" dot={connectionDot} value={`${(fetch.protocol || "").toUpperCase()} · ${fetch.host}`}
        sub={!fetch.configured ? "Credentials missing in .env" : fetch.running ? `Worker running · every ${Math.round(fetch.poll_seconds / 60)} min` : "Worker not running"} />
      <Stat icon={Clock} label="Last check" dot={fetch.last_poll_at ? lastTone : undefined}
        value={fetch.last_poll_at ? formatRelative(fetch.last_poll_at) : "Never"}
        sub={fetch.last_poll_at ? `${formatShortDateTime(fetch.last_poll_at)} · ${fetch.last_poll_status}` : "Waiting for the worker"} />
      <Stat icon={CalendarClock} label="Next check" value={fetch.running && next ? formatUntil(next) : "—"}
        sub={fetch.running && next ? formatShortDateTime(next) : "Starts when the worker runs"} />
      <Stat icon={FileText} label="Newest file on MCX server" value={latest ? latest.name : "—"}
        sub={latest ? `Uploaded ${formatShortDateTime(latest.modified_at)} · ${latest.state}` : "Nothing seen yet"} />
    </StatStrip>
  );
}
