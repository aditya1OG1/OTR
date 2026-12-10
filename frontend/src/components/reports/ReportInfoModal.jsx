import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "../../api/endpoints";
import { formatBytes, formatDateTime, formatRelative } from "../../utils/format";
import { reportTimeText } from "../../utils/reportTime";
import { OtrValue } from "../common/Badges";
import Modal from "../common/Modal";
import Notice from "../common/Notice";
import { SOURCE_LABEL, STATUS_TONE } from "./reportLabels";

export default function ReportInfoModal({ report, onClose }) {
  const fromServer = !["upload", "inbox"].includes(report.source);
  const rows = [
    ["File", <span className="font-mono text-xs">{report.file_name}</span>],
    ["OTR as of", reportTimeText(report) || "—"],
    ["Source", SOURCE_LABEL[report.source] || report.source],
    ...(fromServer
      ? [
          ["Server path", <span className="font-mono text-xs">{report.remote_path || "—"}</span>],
          ["Placed on server", formatDateTime(report.remote_modified_at)],
        ]
      : []),
    ["Received", `${formatDateTime(report.processed_at)} (${formatRelative(report.processed_at)})`],
    ["TM ID", report.tm_ids?.join(", ") || "—"],
    ["Traders", report.row_count || "—"],
    ["Highest OTR", report.max_otr != null ? <OtrValue value={report.max_otr} status={report.max_otr_status} /> : "—"],
    ["Alerts created", report.alerts_created ?? "—"],
    ["Status", <Badge tone={STATUS_TONE[report.status] || "neutral"}>{report.status}</Badge>],
    ["Size", formatBytes(report.size)],
    ["SHA-256", <span className="font-mono text-xs break-all">{report.sha256}</span>],
  ];
  return (
    <Modal title="Report details" onClose={onClose}
      actions={
        <>
          <Button variant="outline" onClick={onClose}>Close</Button>
          {report.available && <Button asChild><a href={api.reportDownloadUrl(report.id)} download><Download />Download file</a></Button>}
        </>
      }>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-b last:border-0">
                <td className="w-40 bg-secondary/50 px-3 py-1.5 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">{label}</td>
                <td className="px-3 py-1.5">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {report.errors?.length > 0 && (
          <Notice tone="critical"><ul className="m-0 list-disc pl-4 text-xs">{report.errors.map((e) => <li key={e}>{e}</li>)}</ul></Notice>
        )}
        {report.warnings?.length > 0 && (
          <Notice tone="warning"><ul className="m-0 list-disc pl-4 text-xs">{report.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>
        )}
      </div>
    </Modal>
  );
}
