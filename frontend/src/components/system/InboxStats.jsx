import { formatRelative } from "../../utils/format";
import InboxOverview from "../reports/InboxOverview";
import Stat from "../common/Stat";

/** System status for exchanges whose reports arrive through the inbox folder (no MCX server details). */
export default function InboxStats({ worker, inbox, exchange }) {
  return (
    <>
      <div className="stat-strip">
        <Stat label="Worker" dot={worker.running ? "normal" : "critical"} value={worker.running ? "Running" : "Stopped"}
          sub={worker.running ? `PID ${worker.pid} · heartbeat ${formatRelative(worker.heartbeat_at)}` : "Start the worker service"} />
      </div>
      <InboxOverview inbox={inbox} running={worker.running} exchange={exchange} />
    </>
  );
}
