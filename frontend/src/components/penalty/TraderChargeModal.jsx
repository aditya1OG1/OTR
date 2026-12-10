import { formatCharge, formatNumber, formatOtr, formatRupees } from "../../utils/format";
import { coolingOffText } from "../../utils/penaltyFormat";
import { OtrValue, StatusBadge } from "../common/Badges";
import { Detail, DetailGrid } from "../common/Details";
import Modal from "../common/Modal";
import { Steps } from "./CalcStep";

const mono = "font-mono text-xs";

export default function TraderChargeModal({ row, rules, onClose }) {
  const m = row.member;
  const e = m.estimate;
  const pct = (row.share * 100).toFixed(2);
  const sloped = e.slabs.reduce((a, s) => a + s.orders, 0);
  const steps = [
    {
      label: "This user's orders for OTR (Final)",
      body: <span className={mono}>Entry&gt;1 {formatNumber(row.entry_gt_1)} + Modify&gt;1 {formatNumber(row.modify_gt_1)} + Cancelled {formatNumber(row.cancelled)} = <strong>{formatNumber(row.final)}</strong></span>,
    },
    {
      label: `Member TM ${m.tm_id} totals (${m.user_count} user${m.user_count === 1 ? "" : "s"})`,
      body: <span className={mono}>Final {formatNumber(e.orders_for_otr)} · Trades {formatNumber(e.trades)}{rules.min_daily_orders ? ` · Orders ${formatNumber(e.total_orders)}` : ""}</span>,
    },
    {
      label: "Member OTR and band",
      body: <><span className={mono}>{formatNumber(e.orders_for_otr)} ÷ {formatNumber(e.trades)} = <strong>{formatOtr(e.otr)}</strong></span><span className="text-muted-foreground"> → {e.band}</span></>,
    },
  ];
  if (rules.min_daily_orders > 0) {
    steps.push({
      label: `${formatNumber(rules.min_daily_orders)} orders/day condition`,
      body: <>{formatNumber(e.total_orders)} orders → <strong className={e.eligible ? "text-critical" : "text-normal"}>{e.eligible ? "met" : "not met, no charge"}</strong></>,
    });
  }
  steps.push(
    {
      label: "Member charge",
      body: (
        <>
          <span className={mono}>Estimate <strong>{formatRupees(e.slab_total)}</strong> ({formatNumber(sloped)} orders above the free {formatNumber(e.free_orders)}, by slab)</span>
          <div className="text-xs text-muted-foreground">Maximum, if every order were charged at the band rate: {formatRupees(e.band_total)} ({formatNumber(e.orders_for_otr)} × ₹{e.rate.toFixed(2)})</div>
          {!e.chargeable && <div className="text-muted-foreground">{e.reason}</div>}
        </>
      ),
    },
    { label: "This user's share", body: <span className={mono}>{formatNumber(row.final)} ÷ {formatNumber(e.orders_for_otr)} = <strong>{pct}%</strong></span> },
    {
      label: "Estimated charge for this user",
      body: (
        <>
          {e.chargeable
            ? <span className={mono}>{formatRupees(e.low)} × {pct}% = <strong className="text-critical">{formatCharge(row.share_low)}</strong></span>
            : <strong className="text-normal">Nil</strong>}
          {e.cooling_off && <div className="text-cooloff">{coolingOffText(rules)}</div>}
        </>
      ),
    },
  );
  return (
    <Modal title={`${row.user_name || row.user_id} · ${m.tm_id}/${row.user_id}`} wide onClose={onClose}>
      <DetailGrid>
        <Detail label="Total orders">{formatNumber(row.total_requests)}</Detail>
        <Detail label="Orders for OTR (Final)">{formatNumber(row.final)}</Detail>
        <Detail label="Total trades">{formatNumber(row.total_trades)}</Detail>
        <Detail label="User OTR"><span className="inline-flex items-center gap-2"><OtrValue value={row.otr} status={row.status} /><StatusBadge status={row.status} /></span></Detail>
      </DetailGrid>
      <Steps steps={steps} />
      <p className="text-xs text-muted-foreground">Estimate only, not an MCX bill. MCX charges the member, not individual users; the user share is for internal allocation.</p>
    </Modal>
  );
}
