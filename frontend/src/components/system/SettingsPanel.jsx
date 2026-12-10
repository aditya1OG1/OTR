import { mcxThresholds } from "../../utils/format";
import Panel from "../common/Panel";
import ThresholdBands from "./ThresholdBands";

function Row({ label, children }) {
  return (
    <tr className="border-b last:border-0">
      <td className="w-44 px-4 py-2 align-top text-[11px] font-bold tracking-wide text-muted-foreground uppercase">{label}</td>
      <td className="px-4 py-2 pr-4 text-sm">{children}</td>
    </tr>
  );
}

export default function SettingsPanel({ data }) {
  const { worker, sftp: server } = data;
  return (
    <Panel title="Settings">
      <table className="w-full border-t">
        <tbody>
          <Row label="Last MCX result">{worker.last_poll_message || "—"}</Row>
          <Row label="MCX check interval">Every {Math.round(worker.poll_seconds / 60)} minutes</Row>
          <Row label="MCX file pattern"><span className="font-mono text-xs">{server.file_glob}</span></Row>
          <Row label="MCX OTR bands"><ThresholdBands thresholds={mcxThresholds(data)} /></Row>
          <Row label="File retention">{data.retention_days} days</Row>
        </tbody>
      </table>
    </Panel>
  );
}
