import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCharge, formatNumber } from "../../utils/format";
import { OtrValue, StatusBadge } from "../common/Badges";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SortHeader from "../common/SortHeader";

const NUM = "text-right tabular-nums";

function compare(a, b, field) {
  const x = field === "charge" ? a.share_low : a[field];
  const y = field === "charge" ? b.share_low : b[field];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x ?? "").localeCompare(String(y ?? ""), "en", { numeric: true });
}

export default function TraderCharges({ members, onInfo }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ field: "charge", order: "desc" });
  const all = useMemo(() => members.flatMap((m) => m.users.map((u) => ({ ...u, tm_id: m.tm_id, tm_name: m.tm_name, member: m }))), [members]);
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = all.filter((r) => !needle || [r.user_name, r.user_id, r.tm_id, r.tm_name].some((v) => String(v ?? "").toLowerCase().includes(needle)));
    list.sort((a, b) => compare(a, b, sort.field) || compare(a, b, "final"));
    return sort.order === "desc" ? list.reverse() : list;
  }, [all, search, sort]);
  const header = (label, field, right) => <SortHeader label={label} field={field} sort={sort} onSort={setSort} className={right ? "text-right" : undefined} />;

  return (
    <Panel fill title="Trader-wise estimated charges"
      subtitle={`${rows.length} of ${all.length} traders · click ⓘ for the trader's calculation`}
      actions={<SearchInput className="w-64" placeholder="Search trader, TM or User ID" value={search}
        onChange={(e) => setSearch(e.target.value)} aria-label="Search penalty traders" />}>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              {header("Trader", "user_name")}{header("TM ID", "tm_id")}{header("User ID", "user_id")}
              {header("Total orders", "total_requests", true)}{header("Final", "final", true)}{header("Trades", "total_trades", true)}
              {header("OTR", "otr", true)}<TableHead>Status</TableHead>{header("Share", "share", true)}{header("Est. charge", "charge", true)}
              <TableHead aria-label="Calculation" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow data-row="charge" key={`${r.key}-${r.member.trading_day}`}>
                <TableCell><div className="font-semibold">{r.user_name || "—"}</div><div className="text-xs text-muted-foreground">{r.tm_name}</div></TableCell>
                <TableCell className="font-mono text-xs">{r.tm_id}</TableCell>
                <TableCell className="font-mono text-xs">{r.user_id}</TableCell>
                <TableCell className={NUM}>{formatNumber(r.total_requests)}</TableCell>
                <TableCell className={NUM}>{formatNumber(r.final)}</TableCell>
                <TableCell className={NUM}>{formatNumber(r.total_trades)}</TableCell>
                <TableCell className="text-right"><OtrValue value={r.otr} status={r.status} /></TableCell>
                <TableCell><StatusBadge status={r.status} /></TableCell>
                <TableCell className={NUM}>{(r.share * 100).toFixed(1)}%</TableCell>
                <TableCell className={NUM}>{r.member.estimate.chargeable ? formatCharge(r.share_low) : "Nil"}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon-sm" className="text-info" title="Show this trader's calculation"
                    aria-label={`Calculation for ${r.user_name || r.user_id}`} onClick={() => onInfo(r)}><Info /></Button>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableEmpty colSpan={11}>{all.length ? "No traders match the search." : "Waiting for the first valid MCX OTR report."}</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
