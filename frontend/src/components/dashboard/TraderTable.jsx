import { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATUS_ROW } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { STATUS_ORDER } from "../../utils/format";
import Panel, { PanelScroll } from "../common/Panel";
import SortHeader from "../common/SortHeader";
import TraderFilters from "./TraderFilters";
import { TRADER_COLUMNS } from "./traderColumns";

const STATUS_RANK = Object.fromEntries(STATUS_ORDER.map((s, i) => [s, i]));

function compare(a, b, field) {
  if (field === "charge") return (a.charge?.share_low ?? 0) - (b.charge?.share_low ?? 0);
  if (field === "status") return (STATUS_RANK[a.status] ?? -1) - (STATUS_RANK[b.status] ?? -1) || a.otr - b.otr;
  const x = a[field];
  const y = b[field];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x ?? "").localeCompare(String(y ?? ""), "en", { numeric: true });
}

export default function TraderTable({ traders, statusFilter, onStatusFilter, onSelectTrader, asOf }) {
  const [search, setSearch] = useState("");
  const [tmFilter, setTmFilter] = useState("");
  const [sort, setSort] = useState({ field: "otr", order: "desc" });

  const tmOptions = useMemo(() => {
    const map = new Map();
    traders.forEach((t) => map.set(t.tm_id, t.tm_name));
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }));
  }, [traders]);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = traders.filter(
      (t) =>
        (!statusFilter || t.status === statusFilter) &&
        (!tmFilter || t.tm_id === tmFilter) &&
        (!needle || [t.user_name, t.tm_name, t.tm_id, t.user_id].some((v) => String(v ?? "").toLowerCase().includes(needle)))
    );
    const sorted = [...filtered].sort((a, b) => compare(a, b, sort.field));
    return sort.order === "desc" ? sorted.reverse() : sorted;
  }, [traders, search, statusFilter, tmFilter, sort]);

  const clear = () => {
    setSearch("");
    setTmFilter("");
    onStatusFilter("");
  };

  return (
    <Panel fill title="Trader OTR"
      subtitle={`${rows.length} of ${traders.length} traders${asOf ? ` · OTR as of ${asOf}` : ""}`}
      actions={<TraderFilters search={search} onSearch={setSearch} status={statusFilter} onStatus={onStatusFilter}
        tm={tmFilter} onTm={setTmFilter} tmOptions={tmOptions} onClear={clear} />}>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              {TRADER_COLUMNS.map((c) => (c.sort
                ? <SortHeader key={c.key} label={c.label} field={c.sort} sort={sort} onSort={setSort} className={c.className?.includes("text-right") ? "text-right" : undefined} />
                : <TableHead key={c.key} className={c.className?.includes("text-right") ? "text-right" : undefined}>{c.label}</TableHead>))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((t) => (
              <TableRow key={t.key} tabIndex={0} className={cn("cursor-pointer", STATUS_ROW[t.status])}
                onClick={() => onSelectTrader(t)} onKeyDown={(e) => e.key === "Enter" && onSelectTrader(t)}>
                {TRADER_COLUMNS.map((c) => <TableCell key={c.key} data-col={c.key} className={c.className} title={c.title?.(t)}>{c.render(t)}</TableCell>)}
              </TableRow>
            ))}
            {!rows.length && (
              <TableEmpty colSpan={TRADER_COLUMNS.length}>
                {traders.length ? "No traders match the current filters." : "Waiting for the first valid MCX OTR report."}
              </TableEmpty>
            )}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
