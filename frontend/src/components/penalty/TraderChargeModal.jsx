import { exchangeInfo } from "../../constants/exchanges";
import { formatNumber, formatOtr, formatRupees, formatCharge } from "../../utils/format";
import { coolingOffText, hasHistory, suspensionText } from "../../utils/penaltyFormat";
import { StatusBadge } from "../common/Badges";
import Modal from "../common/Modal";
import Step from "./CalcStep";
import HistoryCounts from "./HistoryCounts";

function UserOrders({ row, info }) {
  if (!info.detailed) return <span className="mono">{info.ordersLabel} = <strong>{formatNumber(row.final)}</strong></span>;
  return (
    <span className="mono">
      Entry&gt;1 {formatNumber(row.entry_gt_1)} + Modify&gt;1 {formatNumber(row.modify_gt_1)} + Cancelled {formatNumber(row.cancelled)} = <strong>{formatNumber(row.final)}</strong>
    </span>
  );
}

export default function TraderChargeModal({ row, rules, onClose }) {
  const m = row.member;
  const e = m.estimate;
  const info = exchangeInfo(m.exchange);
  const pct = (row.share * 100).toFixed(2);
  const sloped = e.slabs.reduce((a, s) => a + s.orders, 0);
  const steps = [
    { label: `This user's orders for OTR (${info.ordersLabel})`, body: <UserOrders row={row} info={info} /> },
    {
      label: `Member ${info.memberShort} ${m.tm_id} totals (${m.user_count} user${m.user_count === 1 ? "" : "s"})`,
      body: <span className="mono">{info.ordersLabel} {formatNumber(e.orders_for_otr)} · Trades {formatNumber(e.trades)}{rules.min_daily_orders ? ` · Orders ${formatNumber(e.total_orders)}` : ""}</span>,
    },
    {
      label: "Member OTR and band",
      body: <><span className="mono">{formatNumber(e.orders_for_otr)} ÷ {formatNumber(e.trades)} = <strong>{formatOtr(e.otr)}</strong></span><span className="muted"> → {e.band}</span></>,
    },
  ];
  if (rules.min_daily_orders > 0) {
    steps.push({
      label: `${formatNumber(rules.min_daily_orders)} orders/day condition`,
      body: <>{formatNumber(e.total_orders)} orders → <strong className={e.eligible ? "text-critical" : "text-normal"}>{e.eligible ? "met" : "not met, no charge"}</strong></>,
    });
  }
  if (hasHistory(rules)) {
    steps.push({ label: `Member's last ${rules.window_days} trading days`, body: <HistoryCounts estimate={e} rules={rules} /> });
  }
  steps.push(
    {
      label: "Member charge",
      body: (
        <>
          <span className="mono">
            Estimate <strong>{formatRupees(e.slab_total)}</strong> ({formatNumber(sloped)} orders above the free {formatNumber(e.free_orders)}, by slab)
          </span>
          <div className="muted small">Maximum, if every order were charged at the band rate: {formatRupees(e.band_total)} ({formatNumber(e.orders_for_otr)} × ₹{e.rate.toFixed(2)})</div>
          {!e.chargeable && <div className="muted">{e.reason}</div>}
        </>
      ),
    },
    { label: "This user's share", body: <span className="mono">{formatNumber(row.final)} ÷ {formatNumber(e.orders_for_otr)} = <strong>{pct}%</strong></span> },
    {
      label: "Estimated charge for this user",
      body: (
        <>
          {e.chargeable ? (
            <span className="mono">
              {formatRupees(e.low)} × {pct}% = <strong className="text-critical">{formatCharge(row.share_low)}</strong>
            </span>
          ) : <strong className="text-normal">Nil</strong>}
          {e.cooling_off && <div className="text-cooloff">{coolingOffText(rules)}</div>}
          {e.suspension_risk && <div className="text-critical">{suspensionText(rules)}</div>}
        </>
      ),
    },
  );
  return (
    <Modal title={`${m.exchange} · ${row.user_name || row.user_id} · ${m.tm_id}/${row.user_id}`} className="wide" onClose={onClose}>
      <dl className="details-grid compact">
        {info.detailed && <div><dt>Total orders</dt><dd>{formatNumber(row.total_requests)}</dd></div>}
        <div><dt>Orders for OTR ({info.ordersLabel})</dt><dd>{formatNumber(row.final)}</dd></div>
        <div><dt>Total trades</dt><dd>{formatNumber(row.total_trades)}</dd></div>
        <div><dt>User OTR</dt><dd><span className={`otr-value ${row.status}`}>{formatOtr(row.otr)}</span> <StatusBadge status={row.status} /></dd></div>
      </dl>
      <ol className="calc-steps">
        {steps.map((s, i) => <Step key={s.label} n={String(i + 1)} label={s.label}>{s.body}</Step>)}
      </ol>
      <p className="muted small">Estimate only, not an {m.exchange} bill. {m.exchange} charges the member, not individual users; the user share is for internal allocation.</p>
    </Modal>
  );
}
