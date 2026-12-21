import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupees } from "../../utils/format";
import { clientName, formatAmount, formatPercent } from "../../utils/peakFormat";
import Panel, { PanelScroll } from "../common/Panel";

/** Estimated penalty per client for the day, on each client's peak shortfall. */
export default function EstimateTable({ clients, onOpen }) {
  const rows = clients.filter((c) => c.estimate?.penalty > 0).sort((a, b) => b.estimate.total - a.estimate.total);
  return (
    <Panel fill title={`${rows.length} client${rows.length === 1 ? "" : "s"} with an estimated penalty`}>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead><TableHead className="text-right">Peak shortfall</TableHead>
              <TableHead className="text-right">Margin at peak</TableHead><TableHead>Rate</TableHead>
              <TableHead className="text-right">Penalty</TableHead><TableHead className="text-right">GST</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.key} data-row="peak-estimate" className="cursor-pointer" onClick={() => onOpen(c)}>
                <TableCell>
                  <div className="font-mono text-xs font-semibold text-foreground">{c.client}</div>
                  {clientName(c) && <div className="text-xs text-muted-foreground">{clientName(c)}</div>}
                </TableCell>
                <TableCell className="text-right font-semibold text-critical tabular-nums">
                  {formatAmount(c.peak.shortfall)}
                  <div className="text-xs font-normal text-muted-foreground">#{c.peak.number} · {c.peak.time?.slice(0, 5)}</div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatAmount(c.peak.required)}
                  <div className="text-xs text-muted-foreground">{formatPercent(c.estimate.share)} short</div>
                </TableCell>
                <TableCell className="text-xs">
                  <strong className="text-foreground">{formatPercent(c.estimate.rate, 1)}</strong> · {c.estimate.reason}
                  {c.estimate.consecutive_days > 1 && <div className="text-muted-foreground">{c.estimate.consecutive_days} consecutive days · {c.estimate.days_in_month} this month</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatRupees(c.estimate.penalty)}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{formatRupees(c.estimate.gst)}</TableCell>
                <TableCell className="text-right font-semibold text-warning tabular-nums">≈ {formatRupees(c.estimate.total)}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableEmpty colSpan={7}>No client was short at any snapshot on this day — no penalty expected.</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
