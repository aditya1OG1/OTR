import { Clock, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../../api/endpoints";
import { formatDateTime, formatRelative } from "../../utils/format";
import { reportTiming } from "../../utils/reportTime";
import Panel from "../common/Panel";

function Row({ label, children }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right">{children}</span>
    </div>
  );
}

/** Latest MCX report, led by the time its OTR figures are for. */
export default function ReportCard({ report }) {
  const t = reportTiming(report);
  return (
    <Panel title="Latest MCX report" className="xl:h-[236px]"
      actions={report && <Button asChild variant="ghost" size="sm"><a href={api.latestReportUrl()} download><Download />File</a></Button>}>
      {!report ? (
        <p className="px-4 pb-4 text-sm text-muted-foreground">No report processed yet.</p>
      ) : (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2.5">
            <Clock className="size-7 shrink-0 text-primary" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">OTR as of</div>
              <div className="text-2xl leading-tight font-bold tabular-nums">{t.time || "—"}</div>
              <div className="text-xs text-muted-foreground">{t.date || "Date not in report"}</div>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {t.slot && <Row label="Report slot">{t.slot}</Row>}
            <Row label="File"><span className="font-mono text-xs" title={report.file_name}>{report.file_name}</span></Row>
            <Row label="Received">
              {formatDateTime(t.receivedAt)} <span className="text-muted-foreground">({formatRelative(t.receivedAt)})</span>
            </Row>
          </div>
        </div>
      )}
    </Panel>
  );
}
