import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { api } from "../../api/endpoints";
import { useApiData } from "../../hooks/useApiData";
import { formatRupees, formatShortDateTime } from "../../utils/format";
import {
  clientName, formatAmount, formatDay, formatPenalty, formatPercent, peakEventLabel, peakEventTone, shareOf,
} from "../../utils/peakFormat";
import { Detail, DetailGrid, SectionTitle } from "../common/Details";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

const shortCell = (value) => (
  <TableCell className={cn("text-right tabular-nums", value > 0 ? "font-semibold text-critical" : "text-muted-foreground")}>
    {value > 0 ? formatAmount(value) : "—"}
  </TableCell>
);

function SmallTable({ head, children, empty, cols }) {
  return (
    <div className="max-h-60 overflow-auto rounded-md border">
      <Table>
        <TableHeader><TableRow>{head}</TableRow></TableHeader>
        <TableBody>
          {children}
          {empty && <TableEmpty colSpan={cols}>{empty}</TableEmpty>}
        </TableBody>
      </Table>
    </div>
  );
}

export default function ClientDetailModal({ row, day, onClose }) {
  const { data, error, loading } = useApiData(() => api.peakClient(row.client, day), { deps: [row.client, day] });
  const est = row.estimate || {};
  return (
    <Modal wide title={`Peak margin · ${row.client}${clientName(row) ? ` · ${clientName(row)}` : ""}`} onClose={onClose}>
      <DetailGrid>
        <Detail label="Margin required">{formatRupees(row.required)}</Detail>
        <Detail label="Collateral">{formatRupees(row.collateral + row.other_credit)}</Detail>
        <Detail label="Shortfall now">
          <span className={row.shortfall > 0 ? "font-semibold text-critical" : "text-normal"}>{row.shortfall > 0 ? formatRupees(row.shortfall) : "None"}</span>
          {row.shortfall > 0 && <span className="text-xs text-muted-foreground"> · {formatPercent(shareOf(row.shortfall, row.required))}</span>}
        </Detail>
        <Detail label="Day peak shortfall">
          {row.peak?.shortfall > 0 ? `${formatRupees(row.peak.shortfall)} at #${row.peak.number} ${row.peak.time?.slice(0, 5)}` : "None"}
        </Detail>
        <Detail label="IM / ELM / Additional">{formatAmount(row.im)} / {formatAmount(row.elm)} / {formatAmount(row.additional)}</Detail>
        <Detail label="TM ID">{row.tm_id}</Detail>
        <Detail label="Est. penalty">
          {formatPenalty(est)}{est.penalty > 0 && <span className="text-xs text-muted-foreground"> + {formatRupees(est.gst)} GST</span>}
        </Detail>
        <Detail label="Rate applied">
          {est.penalty > 0 ? `${formatPercent(est.rate, 1)} · ${est.reason}` : "—"}
          {est.consecutive_days > 1 && <div className="text-xs text-muted-foreground">{est.consecutive_days} consecutive days · {est.days_in_month} this month</div>}
        </Detail>
      </DetailGrid>

      <Notice tone="critical">{error}</Notice>
      {loading && !data && <p className="mt-3 text-sm text-muted-foreground">Loading…</p>}
      {data && (
        <>
          <SectionTitle>Snapshots on {formatDay(data.day)}</SectionTitle>
          <SmallTable cols={5} empty={!data.series.length && "No snapshot detail kept for this day."}
            head={<><TableHead>Snapshot</TableHead><TableHead className="text-right">Required</TableHead>
              <TableHead className="text-right">Collateral</TableHead><TableHead className="text-right">Shortfall</TableHead><TableHead className="text-right">Share</TableHead></>}>
            {data.series.map((p) => (
              <TableRow key={`${p.number}-${p.time}`}>
                <TableCell>#{p.number} · {p.time?.slice(0, 5)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatAmount(p.required)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatAmount(p.collateral)}</TableCell>
                {shortCell(p.shortfall)}
                <TableCell className="text-right tabular-nums text-muted-foreground">{p.shortfall > 0 ? formatPercent(shareOf(p.shortfall, p.required)) : "—"}</TableCell>
              </TableRow>
            ))}
          </SmallTable>

          <SectionTitle>Recent days</SectionTitle>
          <SmallTable cols={4} empty={!data.days.length && "No history."}
            head={<><TableHead>Day</TableHead><TableHead className="text-right">Peak shortfall</TableHead>
              <TableHead className="text-right">Est. penalty</TableHead><TableHead>Rate</TableHead></>}>
            {data.days.map((d) => (
              <TableRow key={d.day}>
                <TableCell>{formatDay(d.day)}</TableCell>
                {shortCell(d.peak?.shortfall)}
                <TableCell className="text-right tabular-nums">{formatPenalty(d.estimate)}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{d.estimate?.penalty ? `${formatPercent(d.estimate.rate, 1)} · ${d.estimate.reason}` : "—"}</TableCell>
              </TableRow>
            ))}
          </SmallTable>

          <SectionTitle>Alerts</SectionTitle>
          <SmallTable cols={4} empty={!data.alerts.length && "No peak margin alerts for this client."}
            head={<><TableHead>Time</TableHead><TableHead>Event</TableHead><TableHead className="text-right">Shortfall</TableHead><TableHead>Snapshot</TableHead></>}>
            {data.alerts.map((a) => (
              <TableRow key={a.id}>
                <TableCell>{formatShortDateTime(a.created_at)}</TableCell>
                <TableCell><Badge tone={peakEventTone(a.event_type)} outline>{peakEventLabel(a.event_type)}</Badge></TableCell>
                {shortCell(a.shortfall)}
                <TableCell className="text-xs text-muted-foreground">#{a.snapshot_no} · {a.snapshot_time?.slice(0, 5)} · {formatDay(a.trade_date)}</TableCell>
              </TableRow>
            ))}
          </SmallTable>

          <SectionTitle>MCX penalties charged</SectionTitle>
          <SmallTable cols={4} empty={!data.penalties.length && "No penalty for this client in the MCX penalty files received."}
            head={<><TableHead>Trade day</TableHead><TableHead className="text-right">Shortfall</TableHead>
              <TableHead className="text-right">Penalty + GST</TableHead><TableHead>Type</TableHead></>}>
            {data.penalties.map((p, i) => (
              <TableRow key={`${p.trade_date}-${p.type}-${i}`}>
                <TableCell>{formatDay(p.trade_date)}<div className="text-xs text-muted-foreground">charged {formatDay(p.penalty_date)}</div></TableCell>
                {shortCell(p.shortfall)}
                <TableCell className="text-right tabular-nums">{formatRupees(p.total)}</TableCell>
                <TableCell className="text-xs">{p.type}</TableCell>
              </TableRow>
            ))}
          </SmallTable>
        </>
      )}
    </Modal>
  );
}
