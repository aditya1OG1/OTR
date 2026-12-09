import { exchangeInfo } from "../../constants/exchanges";
import { formatCharge, formatNumber, formatOtr, formatRupees } from "../../utils/format";
import { StatusBadge } from "../common/Badges";
import ExchangeBadge from "../common/ExchangeBadge";

export function chargeCell(charge) {
  if (!charge) return { text: "—", title: undefined };
  if (!charge.chargeable) return { text: "Nil", title: charge.reason || undefined };
  const info = exchangeInfo(charge.exchange);
  const share = charge.share < 0.9995 ? ` · this user ${(charge.share * 100).toFixed(1)}% of member ${info.ordersLabel}` : "";
  return {
    text: formatCharge(charge.share_low),
    title: `Estimate only. Member ${info.memberShort} ${charge.tm_id}: OTR ${formatOtr(charge.member_otr)}, estimated ${formatRupees(charge.low)}${share}`,
  };
}

const num = (field) => (t) => formatNumber(t[field]);

/** Table columns for an exchange tab. MCX reports have order breakdowns and charge rules; NSE/BSE do not. */
export function traderColumns(exchange) {
  const info = exchangeInfo(exchange);
  const columns = [];
  if (exchange === "ALL") {
    columns.push({ key: "exchange", label: "Exchange", sort: "exchange", render: (t) => <ExchangeBadge item={t} /> });
  }
  columns.push(
    {
      key: "trader", label: "Trader", sort: "user_name",
      render: (t) => (<><div className="cell-title">{t.user_name || "—"}</div><div className="cell-sub">{t.tm_name}</div></>),
    },
    { key: "tm", label: info.memberLabel, sort: "tm_id", className: "mono", render: (t) => t.tm_id },
    { key: "user", label: info.userLabel, sort: "user_id", className: "mono", render: (t) => t.user_id },
  );
  if (info.detailed) {
    columns.push(
      {
        key: "orders", label: "Total orders", sort: "total_requests", className: "num", render: num("total_requests"),
        title: (t) => (t.total_entry == null ? undefined
          : `Entry ${formatNumber(t.total_entry)} · Modify ${formatNumber(t.total_modify)} · Cancelled ${formatNumber(t.cancelled)}`),
      },
      { key: "entry", label: "Entry >1", className: "num", render: num("entry_gt_1") },
      { key: "modify", label: "Modify >1", className: "num", render: num("modify_gt_1") },
      { key: "cancelled", label: "Cancelled", className: "num", render: num("cancelled") },
    );
  }
  columns.push(
    { key: "trades", label: "Total trades", sort: "total_trades", className: "num", render: num("total_trades") },
    { key: "final", label: info.ordersLabel, sort: "final", className: "num", render: num("final") },
    { key: "otr", label: "OTR", sort: "otr", className: "num",
      render: (t) => <span className={`otr-value ${t.status}`}>{formatOtr(t.otr)}</span> },
    { key: "status", label: "Status", sort: "status", render: (t) => <StatusBadge status={t.status} /> },
  );
  if (info.penalty) {
    columns.push({
      key: "charge", label: "Est. charge", sort: "charge", className: "num est-charge",
      title: (t) => chargeCell(t.charge).title,
      render: (t) => (
        <>
          {chargeCell(t.charge).text}
          {t.charge?.cooling_off && <div className="cell-sub text-cooloff">cooling-off risk</div>}
          {t.charge?.suspension_risk && <div className="cell-sub text-critical">suspension risk</div>}
        </>
      ),
    });
  }
  return columns;
}
