import { ALL } from "../../constants/exchanges";
import Panel from "../common/Panel";
import ThresholdBands from "./ThresholdBands";

export default function SettingsPanel({ data, exchange }) {
  const { worker, sftp: server, inbox } = data;
  const byExchange = data.thresholds_by_exchange || { MCX: data.thresholds };
  const shown = exchange === ALL ? Object.keys(byExchange) : [exchange];
  const showMcx = exchange === ALL || exchange === "MCX";
  return (
    <Panel title="Settings">
      <div className="table-scroll">
        <table className="data-table compact kv-table">
          <tbody>
            {showMcx && (
              <>
                <tr><td>Last MCX result</td><td>{worker.last_poll_message || "—"}</td></tr>
                <tr><td>MCX check interval</td><td>Every {Math.round(worker.poll_seconds / 60)} minutes</td></tr>
                <tr><td>MCX file pattern</td><td className="mono">{server.file_glob}</td></tr>
              </>
            )}
            {inbox && <tr><td>Inbox folder</td><td><span className="mono">{inbox.path}</span> · every {inbox.poll_seconds} s</td></tr>}
            {shown.map((code) => (
              <tr key={code}><td>{code} OTR bands</td><td><ThresholdBands thresholds={byExchange[code]} /></td></tr>
            ))}
            <tr><td>File retention</td><td>{data.retention_days} days</td></tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
