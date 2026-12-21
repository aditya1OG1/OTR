import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { api } from "../../api/endpoints";
import { useApiData } from "../../hooks/useApiData";
import { formatRupees } from "../../utils/format";
import { clientName, formatAmount, formatDay } from "../../utils/peakFormat";
import Notice from "../common/Notice";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";

const SNAPSHOT_COLUMNS = [
  ["im", "IM"], ["elm", "ELM"], ["additional", "Additional"], ["required", "Total margin"],
  ["collateral", "Collateral"], ["other_credit", "Other credit"], ["shortfall", "Shortfall"],
];
const PENALTY_COLUMNS = [["shortfall", "Shortfall"], ["penalty", "Penalty"], ["gst", "GST"], ["total", "Total"]];
const FILTERS = [["", "All rows"], ["short", "Shortfall only"]];

const sum = (rows, key) => rows.reduce((total, r) => total + (Number(r[key]) || 0), 0);

function Amount({ value, highlight }) {
  return (
    <TableCell className={cn("text-right tabular-nums", highlight && value > 0 && "font-semibold text-critical", !value && "text-muted-foreground")}>
      {value ? formatAmount(value) : "0"}
    </TableCell>
  );
}

export default function PeakReportView({ file }) {
  const { data, error, loading } = useApiData(() => api.peakFileRows(file.id), { deps: [file.id] });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const penalty = file.kind === "penalty";
  const columns = penalty ? PENALTY_COLUMNS : SNAPSHOT_COLUMNS;
  const amountKey = penalty ? "penalty" : "shortfall";

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (data?.rows ?? []).filter((r) => (!filter || r[amountKey] > 0)
      && (!needle || [r.client, r.name, r.type, r.remarks].some((v) => String(v ?? "").toLowerCase().includes(needle))));
  }, [data, search, filter, amountKey]);

  const title = penalty ? `MCX penalty file · ${file.file_name}`
    : `Snapshot ${file.snapshot_no ?? "?"} · ${file.snapshot_time?.slice(0, 5) || ""} on ${formatDay(file.trade_date)}`;
  const subtitle = penalty ? `${data?.rows?.length ?? file.row_count} rows`
    : `${file.file_name} · TM ${data?.tm_id || "—"} · ${file.row_count} clients · ${file.shortfall_clients || 0} short (${formatRupees(file.total_shortfall || 0)})`;

  return (
    <Panel fill title={title} subtitle={subtitle} className="min-w-0 flex-1"
      actions={
        <>
          <SearchInput placeholder="Search client" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search report" />
          <SimpleSelect value={filter} onChange={setFilter} options={FILTERS} aria-label="Row filter" className="w-36" />
          {file.available && (
            <Button asChild variant="outline"><a href={api.peakFileUrl(file.id)}><Download />Download</a></Button>
          )}
        </>
      }>
      {(error || file.status === "rejected") && (
        <div className="px-4 pb-3"><Notice tone="critical">{error || file.message}</Notice></div>
      )}
      <PanelScroll>
        <Table className="text-[13px] [&_td]:px-2 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th]:px-2 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
          <TableHeader>
            <TableRow>
              {penalty && <><TableHead>Trade day</TableHead><TableHead>Penalty day</TableHead></>}
              <TableHead>Client</TableHead>
              {penalty && <TableHead>Type</TableHead>}
              {columns.map(([key, label]) => <TableHead key={key} className="text-right">{label}</TableHead>)}
              {penalty && <TableHead>Remarks</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={`${r.client}-${r.type || ""}-${i}`} data-row="report-line">
                {penalty && <><TableCell>{formatDay(r.trade_date)}</TableCell><TableCell>{formatDay(r.penalty_date)}</TableCell></>}
                <TableCell>
                  <span className="font-mono text-xs font-semibold text-foreground">{r.client || "—"}</span>
                  {clientName(r) && <span className="ml-2 text-xs text-muted-foreground">{clientName(r)}</span>}
                </TableCell>
                {penalty && <TableCell className="text-xs">{r.type || "—"}</TableCell>}
                {columns.map(([key]) => <Amount key={key} value={r[key]} highlight={key === amountKey || key === "total"} />)}
                {penalty && <TableCell className="max-w-56 truncate text-xs text-muted-foreground" title={r.remarks}>{r.remarks || "—"}</TableCell>}
              </TableRow>
            ))}
            {rows.length > 0 && (
              <TableRow className="sticky bottom-0 bg-secondary font-semibold">
                {penalty && <><TableCell /><TableCell /></>}
                <TableCell>Total · {rows.length} row{rows.length === 1 ? "" : "s"}</TableCell>
                {penalty && <TableCell />}
                {columns.map(([key]) => <TableCell key={key} className="text-right tabular-nums">{formatAmount(sum(rows, key))}</TableCell>)}
                {penalty && <TableCell />}
              </TableRow>
            )}
            {!rows.length && !loading && (
              <TableEmpty colSpan={columns.length + (penalty ? 5 : 1)}>
                {data?.rows?.length ? "No rows match the filters." : "No rows to show."}
              </TableEmpty>
            )}
            {loading && !data && <TableEmpty colSpan={columns.length + 5}>Loading…</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
