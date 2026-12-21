import { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupees } from "../../utils/format";
import { formatAmount, formatDay } from "../../utils/peakFormat";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";

const FILTERS = [["charged", "Charged only"], ["", "All rows"]];

/** Rows from the MCX penalty files (actual charges). */
export default function McxPenaltyTable({ rows }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("charged");
  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((r) => (!filter || r.penalty > 0)
      && (!needle || [r.client, r.name, r.type, r.remarks].some((v) => String(v ?? "").toLowerCase().includes(needle))));
  }, [rows, search, filter]);

  return (
    <Panel fill title={`${shown.length} row${shown.length === 1 ? "" : "s"}`}
      actions={
        <>
          <SearchInput placeholder="Search client" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search penalty rows" />
          <SimpleSelect value={filter} onChange={setFilter} options={FILTERS} aria-label="Penalty filter" className="w-36" />
        </>
      }>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Trade day</TableHead><TableHead>Client</TableHead><TableHead>Type</TableHead>
              <TableHead className="text-right">Shortfall</TableHead><TableHead className="text-right">Penalty</TableHead>
              <TableHead className="text-right">GST</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((r, i) => (
              <TableRow key={`${r.penalty_date}-${r.trade_date}-${r.client}-${r.type}-${i}`} data-row="mcx-penalty">
                <TableCell>{formatDay(r.trade_date)}<div className="text-xs text-muted-foreground">file {formatDay(r.penalty_date)}</div></TableCell>
                <TableCell>
                  <div className="font-mono text-xs font-semibold text-foreground">{r.client || "—"}</div>
                  <div className="text-xs text-muted-foreground">{r.name || `TM ${r.tm_id}`}</div>
                </TableCell>
                <TableCell className="text-xs">{r.type || "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{r.shortfall ? formatAmount(r.shortfall) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupees(r.penalty)}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{formatRupees(r.gst)}</TableCell>
                <TableCell className={r.total ? "text-right font-semibold text-critical tabular-nums" : "text-right tabular-nums text-muted-foreground"}>{formatRupees(r.total)}</TableCell>
                <TableCell className="max-w-64 truncate text-xs text-muted-foreground" title={r.remarks}>{r.remarks || "—"}</TableCell>
              </TableRow>
            ))}
            {!shown.length && (
              <TableEmpty colSpan={8}>
                {rows.length ? "No penalty charged in the MCX penalty files received." : "No MCX penalty files received yet."}
              </TableEmpty>
            )}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
