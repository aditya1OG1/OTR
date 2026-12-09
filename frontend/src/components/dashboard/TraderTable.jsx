import { useMemo, useState } from "react";
import { exchangeInfo, exchangeName } from "../../constants/exchanges";
import { STATUS_ORDER } from "../../utils/format";
import Panel from "../common/Panel";
import SortHeader from "../common/SortHeader";
import TraderFilters from "./TraderFilters";
import { traderColumns } from "./traderColumns";

const STATUS_RANK = Object.fromEntries(STATUS_ORDER.map((s, i) => [s, i]));

function compare(a, b, field) {
  if (field === "charge") return (a.charge?.share_low ?? 0) - (b.charge?.share_low ?? 0);
  if (field === "status") return (STATUS_RANK[a.status] ?? -1) - (STATUS_RANK[b.status] ?? -1) || a.otr - b.otr;
  const x = a[field];
  const y = b[field];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x ?? "").localeCompare(String(y ?? ""), "en", { numeric: true });
}

export default function TraderTable({ traders, exchange, statusFilter, onStatusFilter, onSelectTrader }) {
  const [search, setSearch] = useState("");
  const [tmFilter, setTmFilter] = useState("");
  const [sort, setSort] = useState({ field: "otr", order: "desc" });
  const columns = useMemo(() => traderColumns(exchange), [exchange]);
  const info = exchangeInfo(exchange);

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
    <Panel
      className="fill"
      title="Trader OTR"
      subtitle={`${rows.length} of ${traders.length} traders`}
      actions={
        <TraderFilters search={search} onSearch={setSearch} status={statusFilter} onStatus={onStatusFilter}
          tm={tmFilter} onTm={setTmFilter} tmOptions={tmOptions} memberLabel={info.memberLabel} onClear={clear} />
      }
    >
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => (c.sort
                ? <SortHeader key={c.key} label={c.label} field={c.sort} sort={sort} onSort={setSort} className={c.className} />
                : <th key={c.key} className={c.className}>{c.label}</th>))}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.key} className={`row-${t.status?.toLowerCase()}`} onClick={() => onSelectTrader(t)} tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && onSelectTrader(t)}>
                {columns.map((c) => <td key={c.key} className={c.className} title={c.title?.(t)}>{c.render(t)}</td>)}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={columns.length} className="empty-state">
                  {traders.length ? "No traders match the current filters." : `Waiting for the first valid OTR report for ${exchangeName(exchange)}.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
