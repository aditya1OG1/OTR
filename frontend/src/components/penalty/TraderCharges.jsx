import { useMemo, useState } from "react";
import { exchangeInfo } from "../../constants/exchanges";
import { formatNumber, formatOtr, formatCharge } from "../../utils/format";
import { StatusBadge } from "../common/Badges";
import ExchangeBadge from "../common/ExchangeBadge";
import Panel from "../common/Panel";
import SortHeader from "../common/SortHeader";

function compare(a, b, field) {
  const x = field === "charge" ? a.share_low : a[field];
  const y = field === "charge" ? b.share_low : b[field];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x ?? "").localeCompare(String(y ?? ""), "en", { numeric: true });
}

export default function TraderCharges({ members, onInfo, exchange }) {
  const info = exchangeInfo(exchange);
  const showExchange = !exchange;
  const showTotal = info.detailed;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ field: "charge", order: "desc" });
  const all = useMemo(() => members.flatMap((m) => m.users.map((u) => ({ ...u, exchange: m.exchange, tm_id: m.tm_id, tm_name: m.tm_name, member: m }))), [members]);
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = all.filter((r) => !needle || [r.user_name, r.user_id, r.tm_id, r.tm_name].some((v) => String(v ?? "").toLowerCase().includes(needle)));
    list.sort((a, b) => compare(a, b, sort.field) || compare(a, b, "final"));
    return sort.order === "desc" ? list.reverse() : list;
  }, [all, search, sort]);

  return (
    <Panel
      className="fill"
      title="Trader-wise estimated charges"
      subtitle={`${rows.length} of ${all.length} traders · click i for the trader's calculation`}
      actions={<input type="search" placeholder={`Search trader, ${info.memberShort} or ${info.userLabel}`} value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search penalty traders" />}
    >
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {showExchange && <SortHeader label="Exchange" field="exchange" sort={sort} onSort={setSort} />}
              <SortHeader label="Trader" field="user_name" sort={sort} onSort={setSort} />
              <SortHeader label={info.memberLabel} field="tm_id" sort={sort} onSort={setSort} />
              <SortHeader label={info.userLabel} field="user_id" sort={sort} onSort={setSort} />
              {showTotal && <SortHeader label="Total orders" field="total_requests" sort={sort} onSort={setSort} className="num" />}
              <SortHeader label={info.ordersLabel} field="final" sort={sort} onSort={setSort} className="num" />
              <SortHeader label="Trades" field="total_trades" sort={sort} onSort={setSort} className="num" />
              <SortHeader label="OTR" field="otr" sort={sort} onSort={setSort} className="num" />
              <th>Status</th>
              <SortHeader label="Share" field="share" sort={sort} onSort={setSort} className="num" />
              <SortHeader label="Est. charge" field="charge" sort={sort} onSort={setSort} className="num" />
              <th className="actions" aria-label="Calculation" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.key}-${r.member.trading_day}`} className="penalty-row">
                {showExchange && <td><ExchangeBadge code={r.exchange} /></td>}
                <td><div className="cell-title">{r.user_name || "—"}</div><div className="cell-sub">{r.tm_name}</div></td>
                <td className="mono">{r.tm_id}</td>
                <td className="mono">{r.user_id}</td>
                {showTotal && <td className="num">{formatNumber(r.total_requests)}</td>}
                <td className="num">{formatNumber(r.final)}</td>
                <td className="num">{formatNumber(r.total_trades)}</td>
                <td className="num"><span className={`otr-value ${r.status}`}>{formatOtr(r.otr)}</span></td>
                <td><StatusBadge status={r.status} /></td>
                <td className="num">{(r.share * 100).toFixed(1)}%</td>
                <td className="num est-charge">
                  {r.member.estimate.chargeable ? formatCharge(r.share_low) : "Nil"}
                </td>
                <td className="actions">
                  <button type="button" className="info-button" aria-label={`Calculation for ${r.user_name || r.user_id}`} title="Show this trader's calculation" onClick={() => onInfo(r)}>i</button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={10 + (showExchange ? 1 : 0) + (showTotal ? 1 : 0)} className="empty-state">{all.length ? "No traders match the search." : `Waiting for the first valid ${exchange || ""} OTR report.`.replace("  ", " ")}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
