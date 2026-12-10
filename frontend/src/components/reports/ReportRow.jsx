import { Fragment } from "react";
import { Download, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { api } from "../../api/endpoints";
import { formatBytes, formatRelative, formatShortDateTime } from "../../utils/format";
import { reportTiming } from "../../utils/reportTime";
import { OtrValue } from "../common/Badges";
import { SOURCE_LABEL, STATUS_TONE, fileType } from "./reportLabels";

const FILE_ICON = {
  processed: "text-normal border-normal/35",
  rejected: "text-critical border-critical/35",
};

function Problems({ report, expanded, onToggle }) {
  const errors = report.errors?.length || 0;
  const warnings = report.warnings?.length || 0;
  if (!errors && !warnings) return null;
  const label = errors ? `${errors} error${errors > 1 ? "s" : ""}` : `${warnings} warning${warnings > 1 ? "s" : ""}`;
  return <button type="button" onClick={onToggle} className="ml-2 cursor-pointer text-xs font-semibold text-primary hover:underline">{expanded ? "Hide" : label}</button>;
}

export default function ReportRow({ report: r, expanded, onToggle, onInfo }) {
  const notes = [...(r.errors || []), ...(r.warnings || [])];
  const t = reportTiming(r);
  return (
    <Fragment>
      <TableRow data-row="report" className={cn(notes.length && "cursor-pointer")} onClick={() => notes.length && onToggle()}>
        <TableCell>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={cn("grid h-[30px] w-[26px] shrink-0 place-items-center rounded border border-input bg-accent text-[8.5px] font-extrabold text-muted-foreground", FILE_ICON[r.status])}>
              {fileType(r.file_name)}
            </span>
            <div className="max-w-80 min-w-0">
              <div className="truncate font-mono text-xs" title={r.file_name}>{r.file_name}</div>
              <div className="text-xs text-muted-foreground">{formatBytes(r.size)}</div>
            </div>
          </div>
        </TableCell>
        <TableCell>
          {t?.time ? <><div className="font-semibold tabular-nums">{t.time}</div><div className="text-xs text-muted-foreground">{t.date}</div></> : (r.trade_dates?.join(", ") || "—")}
        </TableCell>
        <TableCell className="text-right tabular-nums">{r.row_count || "—"}</TableCell>
        <TableCell className="text-right">{r.max_otr != null ? <OtrValue value={r.max_otr} status={r.max_otr_status} /> : "—"}</TableCell>
        <TableCell className="text-right tabular-nums">{r.alerts_created ?? "—"}</TableCell>
        <TableCell>
          <Badge tone={STATUS_TONE[r.status] || "neutral"}>{r.status}</Badge>
          <Problems report={r} expanded={expanded} onToggle={onToggle} />
          <div className="text-xs text-muted-foreground">{SOURCE_LABEL[r.source] || r.source}</div>
        </TableCell>
        <TableCell title={r.processed_at}>
          <div>{formatShortDateTime(r.processed_at)}</div>
          <div className="text-xs text-muted-foreground">{formatRelative(r.processed_at)}</div>
        </TableCell>
        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
          <span className="inline-flex items-center gap-1.5">
            <Button variant="ghost" size="icon-sm" className="text-info" title="Where this file came from" aria-label="Report details" onClick={onInfo}><Info /></Button>
            {r.available
              ? <Button asChild variant="outline" size="sm"><a href={api.reportDownloadUrl(r.id)} download><Download />Download</a></Button>
              : <span className="text-xs text-muted-foreground" title="Removed by the retention policy">Expired</span>}
          </span>
        </TableCell>
      </TableRow>
      {expanded && (
        <tr data-row="report-errors" className="border-b bg-critical/10 text-red-200">
          <td colSpan={8} className="px-4 py-2">
            <ul className="m-0 list-disc pl-4 text-xs">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
