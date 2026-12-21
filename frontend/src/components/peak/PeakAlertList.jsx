import { Fragment, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatRelative, formatShortDateTime } from "../../utils/format";
import { formatAmount, formatDay, formatPenalty, formatPercent, peakEventLabel, peakEventTone } from "../../utils/peakFormat";
import { deliverySummary } from "../alerts/AlertList";
import { DeliveryChip } from "../common/Badges";
import { PanelScroll } from "../common/Panel";

const ACCENT = {
  PM_SHORTFALL: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--critical)]",
  PM_INCREASED: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--warning)]",
  PM_CLEARED: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--normal)]",
};

function DetailRow({ alert }) {
  const label = "mb-1 block text-[10.5px] font-bold tracking-wider text-muted-foreground uppercase";
  return (
    <tr data-row="alert-detail" className="border-b bg-secondary">
      <td colSpan={9} className="px-4 py-3">
        <div className="grid gap-x-5 gap-y-2 text-sm lg:grid-cols-[2fr_1.4fr_1.4fr_2fr]">
          <div><span className={label}>Message</span>{alert.message}</div>
          <div>
            <span className={label}>Margin</span>
            IM {formatAmount(alert.im)} · ELM {formatAmount(alert.elm)} · Additional {formatAmount(alert.additional)}
          </div>
          <div><span className={label}>Collateral</span>{formatAmount((alert.collateral || 0) + (alert.other_credit || 0))}</div>
          <div><span className={label}>File</span><span className="font-mono text-xs">{alert.source_file || "—"}</span></div>
          <div className="lg:col-span-4">
            <span className={label}>Deliveries</span>
            <span className="flex flex-wrap gap-1.5">
              {(alert.deliveries || []).map((d) => <DeliveryChip key={`${d.channel}-${d.audience}`} delivery={d} peak />)}
            </span>
          </div>
        </div>
      </td>
    </tr>
  );
}

export default function PeakAlertList({ alerts, onRetry, emptyText = "No peak margin alerts recorded." }) {
  const [open, setOpen] = useState(null);
  return (
    <PanelScroll>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead><TableHead>Client</TableHead><TableHead>Alert</TableHead><TableHead>Snapshot</TableHead>
            <TableHead className="text-right">Shortfall</TableHead><TableHead className="text-right">Margin</TableHead>
            <TableHead className="text-right">Est. penalty</TableHead><TableHead>Notifications</TableHead><TableHead aria-label="Actions" />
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
                <TableRow data-row="alert" className={cn("cursor-pointer", ACCENT[alert.event_type])} onClick={toggle}>
                  <TableCell title={alert.created_at}>
                    <div>{formatShortDateTime(alert.created_at)}</div>
                    <div className="text-xs text-muted-foreground">{formatRelative(alert.created_at)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold text-foreground">{alert.user_id}</div>
                    <div className="text-xs text-muted-foreground">{alert.user_name || `TM ${alert.tm_id}`}</div>
                  </TableCell>
                  <TableCell><Badge tone={peakEventTone(alert.event_type)} outline>{peakEventLabel(alert.event_type)}</Badge></TableCell>
                  <TableCell className="text-xs">#{alert.snapshot_no} · {alert.snapshot_time?.slice(0, 5)}<div className="text-muted-foreground">{formatDay(alert.trade_date)}</div></TableCell>
                  <TableCell className={cn("text-right tabular-nums", alert.shortfall > 0 ? "font-semibold text-critical" : "text-normal")}>
                    {alert.shortfall > 0 ? formatAmount(alert.shortfall) : "Cleared"}
                    {alert.previous_shortfall != null && <div className="text-xs font-normal text-muted-foreground">was {formatAmount(alert.previous_shortfall)}</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatAmount(alert.required)}
                    {alert.shortfall_share != null && alert.shortfall > 0 && <div className="text-xs text-muted-foreground">{formatPercent(alert.shortfall_share)} short</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums" title={alert.penalty?.reason}>{formatPenalty(alert.penalty)}</TableCell>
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
          {!alerts.length && <TableEmpty colSpan={9}>{emptyText}</TableEmpty>}
        </TableBody>
      </Table>
    </PanelScroll>
  );
}
