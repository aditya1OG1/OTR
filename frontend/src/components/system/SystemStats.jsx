import { Activity, CircleAlert, Clock, Server } from "lucide-react";
import { formatRelative, formatShortDateTime } from "../../utils/format";
import Stat, { StatStrip } from "../common/Stat";

export default function SystemStats({ worker, server }) {
  return (
    <StatStrip>
      <Stat icon={Activity} label="Worker" dot={worker.running ? "normal" : "critical"} value={worker.running ? "Running" : "Stopped"}
        sub={worker.running ? `PID ${worker.pid} · heartbeat ${formatRelative(worker.heartbeat_at)}` : "Start the worker service"} />
      <Stat icon={Clock} label="Last MCX check"
        dot={worker.last_poll_at ? (worker.last_poll_status === "error" ? "critical" : "normal") : undefined}
        value={worker.last_poll_at ? formatRelative(worker.last_poll_at) : "Never"}
        sub={worker.last_poll_at ? `${formatShortDateTime(worker.last_poll_at)} · ${worker.last_poll_status}` : "—"} />
      <Stat icon={Server} label="MCX report server" dot={server.configured ? "normal" : "warning"}
        value={`${server.protocol.toUpperCase()} · ${server.host}`}
        sub={server.configured ? `Port ${server.port} · ${server.remote_dir}` : "Not configured in .env"} />
      <Stat icon={CircleAlert} label="Last error" dot={worker.last_error ? "critical" : "normal"}
        value={worker.last_error ? formatRelative(worker.last_error_at) : "None"} sub={worker.last_error || "No errors recorded"} />
    </StatStrip>
  );
}
