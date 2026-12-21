import { Fragment, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATUS_ROW } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatNumber, formatOtr, formatRelative, formatShortDateTime } from "../../utils/format";
import { formatReportTime } from "../../utils/reportTime";
import { DeliveryChip, EventBadge, OtrValue, StatusBadge } from "../common/Badges";
import { PanelScroll } from "../common/Panel";

export function deliverySummary(deliveries = []) {
  const count = (status) => deliveries.filter((d) => d.status === status).length;
  const active = deliveries.filter((d) => d.status !== "disabled").length;
  if (!active) return { text: "Notifications off", tone: "text-muted-foreground/70" };
  const [sent, pending, failed, skipped] = ["sent", "pending", "failed", "skipped"].map(count);
  const parts = [];
  if (sent) parts.push(`${sent} sent`);
  if (pending) parts.push(`${pending} pending`);
  if (failed) parts.push(`${failed} failed`);
  if (skipped) parts.push(`${skipped} skipped`);
  return { text: parts.join(" · "), tone: failed ? "text-critical" : pending ? "text-warning" : "text-normal" };
}

function orderBreakdown(alert) {
  if (alert.total_entry == null) return undefined;
  return `Entry ${formatNumber(alert.total_entry)} · Modify ${formatNumber(alert.total_modify)} · Cancelled ${formatNumber(alert.cancelled)}`;
}

function Was({ children }) {
  return <div className="text-xs text-muted-foreground">was {children}</div>;
}

function DetailRow({ alert }) {
  const label = "mb-1 block text-[10.5px] font-bold tracking-wider text-muted-foreground uppercase";
  return (
    <tr data-row="alert-detail" className="border-b bg-secondary">
      <td colSpan={10} className="px-4 py-3">
        <div className="grid gap-x-5 gap-y-2 text-sm lg:grid-cols-[2fr_1fr_1.4fr_2fr]">
          <div><span className={label}>Message</span>{alert.message}</div>
          <div><span className={label}>OTR as of</span>{formatReportTime(alert.trade_date)}</div>
          <div>
            <span className={label}>Orders</span>
            {formatNumber(alert.total_requests)} total · Entry {formatNumber(alert.total_entry)} · Modify {formatNumber(alert.total_modify)} · Cancelled {formatNumber(alert.cancelled)} · Final {formatNumber(alert.final)}
          </div>
          <div><span className={label}>Report</span><span className="font-mono text-xs">{alert.source_file || "—"}</span></div>
          <div className="lg:col-span-4">
            <span className={label}>Deliveries</span>
            <span className="flex flex-wrap gap-1.5">
              {(alert.deliveries || []).map((d) => <DeliveryChip key={`${d.channel}-${d.audience}`} delivery={d} />)}
            </span>
          </div>
        </div>
      </td>
    </tr>
  );
}

export default function AlertList({ alerts, onRetry, emptyText = "No alerts recorded." }) {
  const [open, setOpen] = useState(null);

  return (
    <PanelScroll>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead><TableHead>Trader</TableHead><TableHead>ID</TableHead><TableHead>Alert</TableHead>
            <TableHead>Status change</TableHead><TableHead className="text-right">OTR</TableHead>
            <TableHead className="text-right">Orders</TableHead><TableHead className="text-right">Trades</TableHead>
            <TableHead>Notifications</TableHead><TableHead aria-label="Actions" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {alerts.map((alert) => {
            const summary = deliverySummary(alert.deliveries);
            const canRetry = onRetry && alert.deliveries?.some((d) => d.status === "failed" || d.status === "skipped");
            const expanded = open === alert.id;
            const toggle = () => setOpen(expanded ? null : alert.id);
            return (
              <Fragment key={alert.id}>
                <TableRow data-row="alert" className={cn("cursor-pointer", STATUS_ROW[alert.status])} onClick={toggle}>
                  <TableCell title={alert.created_at}>
                    <div>{formatShortDateTime(alert.created_at)}</div>
                    <div className="text-xs text-muted-foreground">{formatRelative(alert.created_at)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold">{alert.user_name || "Unknown trader"}</div>
                    <div className="text-xs text-muted-foreground">{alert.tm_name}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{alert.tm_id}/{alert.user_id}</TableCell>
                  <TableCell><EventBadge eventType={alert.event_type} /></TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5">
                      {alert.previous_status ? <StatusBadge status={alert.previous_status} /> : <span className="text-xs text-muted-foreground">NEW</span>}
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                      <StatusBadge status={alert.status} />
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <OtrValue value={alert.otr} status={alert.status} />
                    {alert.previous_otr != null && <Was>{formatOtr(alert.previous_otr)}</Was>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums" title={orderBreakdown(alert)}>
                    {formatNumber(alert.total_requests ?? alert.final)}
                    {alert.previous_total_requests != null && <Was>{formatNumber(alert.previous_total_requests)}</Was>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(alert.total_trades)}
                    {alert.previous_total_trades != null && <Was>{formatNumber(alert.previous_total_trades)}</Was>}
                  </TableCell>
                  <TableCell className={cn("text-xs", summary.tone)}>{summary.text}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <span className="inline-flex items-center gap-1">
                      {canRetry && <Button variant="outline" size="sm" onClick={() => onRetry(alert)}>Retry</Button>}
                      <Button variant="ghost" size="icon-sm" aria-label={expanded ? "Hide details" : "Show details"} onClick={toggle}>
                        {expanded ? <ChevronUp /> : <ChevronDown />}
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
                {expanded && <DetailRow alert={alert} />}
              </Fragment>
            );
          })}
          {!alerts.length && <TableEmpty colSpan={10}>{emptyText}</TableEmpty>}
        </TableBody>
      </Table>
    </PanelScroll>
  );
}
