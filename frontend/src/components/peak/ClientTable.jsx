import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { clientName, formatAmount, formatPenalty, formatPercent, shareOf, shortfallTone } from "../../utils/peakFormat";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";
import SortHeader from "../common/SortHeader";
import SnapshotSelect from "./SnapshotSelect";

const FILTERS = [
  ["short_now", "Short now"],
  ["short_today", "Short at any snapshot"],
  ["alert", "Over alert threshold"],
  ["", "All clients"],
];

const ROW_ACCENT = {
  critical: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--critical)]",
  warning: "[&>td:first-child]:shadow-[inset_3px_0_0_var(--warning)]",
};

const SORT_VALUE = {
  client: (c) => c.client,
  required: (c) => c.required,
  collateral: (c) => c.collateral + c.other_credit,
  shortfall: (c) => c.shortfall,
  peak: (c) => c.peak?.shortfall || 0,
  penalty: (c) => c.estimate?.penalty || 0,
};

function matches(c, needle, filter) {
  if (needle && ![c.client, c.name].some((v) => String(v ?? "").toLowerCase().includes(needle))) return false;
  if (filter === "short_now") return c.shortfall > 0;
  if (filter === "short_today") return (c.peak?.shortfall || 0) > 0;
  if (filter === "alert") return c.over_threshold;
  return true;
}

export default function ClientTable({ clients, snapshots = [], snapshot, onSnapshot, onOpen }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(() => (clients.some((c) => (c.peak?.shortfall || 0) > 0) ? "short_today" : ""));
  const [sort, setSort] = useState({ field: "shortfall", order: "desc" });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const value = SORT_VALUE[sort.field];
    const dir = sort.order === "asc" ? 1 : -1;
    return clients.filter((c) => matches(c, needle, filter))
      .sort((a, b) => (value(a) > value(b) ? dir : value(a) < value(b) ? -dir : 0) || (b.peak?.shortfall || 0) - (a.peak?.shortfall || 0));
  }, [clients, search, filter, sort]);

  const head = (label, field, right = true) => (
    <SortHeader label={label} field={field} sort={sort} onSort={setSort} className={right ? "text-right" : undefined} />
  );

  return (
    <Panel fill title={`${rows.length} client${rows.length === 1 ? "" : "s"}`}
      actions={
        <>
          <SnapshotSelect snapshots={snapshots} value={snapshot} onChange={onSnapshot} />
          <SearchInput placeholder="Search client" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search clients" />
          <SimpleSelect value={filter} onChange={setFilter} options={FILTERS} aria-label="Client filter" className="w-52" />
        </>
      }>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              {head("Client", "client", false)}
              {head("Margin required", "required")}
              {head("Collateral", "collateral")}
              {head("Shortfall now", "shortfall")}
              {head("Day peak", "peak")}
              {head("Est. penalty", "penalty")}
              <TableHead>Alert</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => {
              const tone = shortfallTone(c.shortfall, c.over_threshold);
              const peakShort = c.peak?.shortfall || 0;
              return (
                <TableRow key={c.key} data-row="peak-client" className={cn("cursor-pointer", ROW_ACCENT[tone])} onClick={() => onOpen(c)}>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold text-foreground">{c.client}</div>
                    {clientName(c) && <div className="text-xs text-muted-foreground">{clientName(c)}</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatAmount(c.required)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatAmount(c.collateral + c.other_credit)}</TableCell>
                  <TableCell className={cn("text-right font-semibold tabular-nums", TONE_TEXT[tone])}>
                    {c.shortfall > 0 ? formatAmount(c.shortfall) : "—"}
                    {c.shortfall > 0 && <div className="text-xs font-normal text-muted-foreground">{formatPercent(shareOf(c.shortfall, c.required))} of margin</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {peakShort > 0 ? formatAmount(peakShort) : "—"}
                    {peakShort > 0 && <div className="text-xs text-muted-foreground">#{c.peak.number} · {c.peak.time?.slice(0, 5)}</div>}
                  </TableCell>
                  <TableCell className={cn("text-right tabular-nums", c.estimate?.penalty ? "text-warning" : "text-muted-foreground")}
                    title={c.estimate?.reason}>
                    {formatPenalty(c.estimate)}
                    {c.estimate?.penalty > 0 && <div className="text-xs text-muted-foreground">{formatPercent(c.estimate.rate, 1)}</div>}
                  </TableCell>
                  <TableCell>
                    {c.alert_open ? <Badge tone="critical">Alerted</Badge>
                      : c.over_threshold ? <Badge tone="warning">Over threshold</Badge>
                        : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                </TableRow>
              );
            })}
            {!rows.length && <TableEmpty colSpan={7}>No clients match the filters.</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
