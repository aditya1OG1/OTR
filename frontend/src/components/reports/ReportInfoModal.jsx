import { api } from "../../api/endpoints";
import { formatBytes, formatDateTime, formatOtr, formatRelative } from "../../utils/format";
import Modal from "../common/Modal";
import Notice from "../common/Notice";
import { SOURCE_LABEL, STATUS_TONE } from "./reportLabels";

export default function ReportInfoModal({ report, onClose }) {
  const fromServer = !["upload", "inbox"].includes(report.source);
  const rows = [
    ["Exchange", report.exchange || "Not recognised"],
    ["File", <span className="mono">{report.file_name}</span>],
    ["Source", SOURCE_LABEL[report.source] || report.source],
    ...(fromServer
      ? [
          ["Server path", <span className="mono">{report.remote_path || "—"}</span>],
          ["Placed on server", formatDateTime(report.remote_modified_at)],
        ]
      : []),
    ["Received", `${formatDateTime(report.processed_at)} (${formatRelative(report.processed_at)})`],
    ["Trade date", report.trade_dates?.join(", ") || "—"],
    ["Member ID", report.tm_ids?.join(", ") || "—"],
    ["Traders", report.row_count || "—"],
    ["Highest OTR", report.max_otr != null ? <span className={`otr-value ${report.max_otr_status}`}>{formatOtr(report.max_otr)}</span> : "—"],
    ["Alerts created", report.alerts_created ?? "—"],
    ["Status", <span className={`badge ${STATUS_TONE[report.status] || "neutral"}`}>{report.status}</span>],
    ["Size", formatBytes(report.size)],
    ["SHA-256", <span className="mono small break">{report.sha256}</span>],
  ];
  return (
    <Modal
      title="Report details"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="button" onClick={onClose}>Close</button>
          {report.available && (
            <a className="button primary" href={api.reportDownloadUrl(report.id)} download>Download file</a>
          )}
        </>
      }
    >
      <table className="data-table compact kv-table">
        <tbody>
          {rows.map(([label, value]) => <tr key={label}><td>{label}</td><td>{value}</td></tr>)}
        </tbody>
      </table>
      {report.errors?.length > 0 && (
        <Notice tone="critical">
          <ul className="plain-list small">{report.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </Notice>
      )}
      {report.warnings?.length > 0 && (
        <Notice tone="warning">
          <ul className="plain-list small">{report.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Notice>
      )}
    </Modal>
  );
}
