import { formatCharge, formatNumber, formatOtr, formatRupees } from "../../utils/format";
import { OtrValue, StatusBadge } from "../common/Badges";

export function chargeTitle(charge) {
  if (!charge) return undefined;
  if (!charge.chargeable) return charge.reason || undefined;
  const share = charge.share < 0.9995 ? ` · this user ${(charge.share * 100).toFixed(1)}% of member Final` : "";
  return `Estimate only. Member TM ${charge.tm_id}: OTR ${formatOtr(charge.member_otr)}, estimated ${formatRupees(charge.low)}${share}`;
}

const num = (field) => (t) => formatNumber(t[field]);
const NUM = "text-right tabular-nums";

/** Columns of the MCX trader table. */
export const TRADER_COLUMNS = [
  {
    key: "trader", label: "Trader", sort: "user_name",
    render: (t) => (<><div className="font-semibold">{t.user_name || "—"}</div><div className="text-xs text-muted-foreground">{t.tm_name}</div></>),
  },
  { key: "tm", label: "TM ID", sort: "tm_id", className: "font-mono text-xs", render: (t) => t.tm_id },
  { key: "user", label: "User ID", sort: "user_id", className: "font-mono text-xs", render: (t) => t.user_id },
  {
    key: "orders", label: "Total orders", sort: "total_requests", className: NUM, render: num("total_requests"),
    title: (t) => (t.total_entry == null ? undefined
      : `Entry ${formatNumber(t.total_entry)} · Modify ${formatNumber(t.total_modify)} · Cancelled ${formatNumber(t.cancelled)}`),
  },
  { key: "entry", label: "Entry >1", className: NUM, render: num("entry_gt_1") },
  { key: "modify", label: "Modify >1", className: NUM, render: num("modify_gt_1") },
  { key: "cancelled", label: "Cancelled", className: NUM, render: num("cancelled") },
  { key: "trades", label: "Total trades", sort: "total_trades", className: NUM, render: num("total_trades") },
  { key: "final", label: "Final", sort: "final", className: NUM, render: num("final") },
  { key: "otr", label: "OTR", sort: "otr", className: "text-right", render: (t) => <OtrValue value={t.otr} status={t.status} /> },
  { key: "status", label: "Status", sort: "status", render: (t) => <StatusBadge status={t.status} /> },
  {
    key: "charge", label: "Est. charge", sort: "charge", className: NUM,
    title: (t) => chargeTitle(t.charge),
    render: (t) => (
      <>
        {!t.charge ? "—" : t.charge.chargeable ? formatCharge(t.charge.share_low) : "Nil"}
        {t.charge?.cooling_off && <div className="text-xs text-cooloff">cooling-off risk</div>}
      </>
    ),
  },
];
