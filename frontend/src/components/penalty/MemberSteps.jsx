import { exchangeInfo } from "../../constants/exchanges";
import { formatNumber, formatOtr } from "../../utils/format";
import { coolingOffText, hasHistory, memberCharge, suspensionText } from "../../utils/penaltyFormat";
import Step from "./CalcStep";
import HistoryCounts from "./HistoryCounts";
import SlabTable from "./SlabTable";

function OrdersStep({ member, info }) {
  const t = member.totals;
  if (info.detailed) {
    return (
      <span className="mono">
        Entry&gt;1 {formatNumber(t.entry_gt_1)} + Modify&gt;1 {formatNumber(t.modify_gt_1)} + Cancelled {formatNumber(t.cancelled)} = <strong>{formatNumber(t.final)}</strong>
      </span>
    );
  }
  return <span className="mono">Sum of {info.ordersLabel} for all {info.userLabel.toLowerCase()}s = <strong>{formatNumber(t.final)}</strong></span>;
}

export default function MemberSteps({ member, rules }) {
  const e = member.estimate;
  const info = exchangeInfo(member.exchange);
  const steps = [
    { label: `Orders for OTR (${info.ordersLabel}), all users of the member`, body: <OrdersStep member={member} info={info} /> },
    {
      label: "Member OTR",
      body: (
        <>
          <span className="mono">{formatNumber(e.orders_for_otr)} ÷ {formatNumber(e.trades)} trades = <strong>{formatOtr(e.otr)}</strong></span>
          <span className="muted"> → {e.band}</span>
        </>
      ),
    },
  ];
  if (rules.min_daily_orders > 0) {
    steps.push({
      label: `${formatNumber(rules.min_daily_orders)} orders/day condition`,
      body: (
        <>
          {formatNumber(e.total_orders)} total orders →{" "}
          <strong className={e.eligible ? "text-critical" : "text-normal"}>
            {e.eligible ? "condition met, charge applies" : `below ${formatNumber(rules.min_daily_orders)}, no charge`}
          </strong>
        </>
      ),
    });
  }
  steps.push(
    { label: `Free orders (${rules.free_otr} × trades)`, body: <span className="mono">{rules.free_otr} × {formatNumber(e.trades)} = {formatNumber(e.free_orders)}</span> },
    { label: "Charge by slab", body: <SlabTable estimate={e} /> },
  );
  if (hasHistory(rules)) {
    steps.push({ label: `Last ${rules.window_days} trading days`, body: <HistoryCounts estimate={e} rules={rules} /> });
  }
  steps.push({
    label: "Estimated member charge",
    body: (
      <>
        <strong className={e.chargeable ? "text-critical" : "text-normal"}>{memberCharge(e)}</strong>
        {e.reason && <span className="muted"> · {e.reason}</span>}
        {e.cooling_off && <div className="text-cooloff">{coolingOffText(rules)}</div>}
        {e.suspension_risk && <div className="text-critical">{suspensionText(rules)}</div>}
      </>
    ),
  });
  return (
    <ol className="calc-steps">
      {steps.map((s, i) => <Step key={s.label} n={String(i + 1)} label={s.label}>{s.body}</Step>)}
    </ol>
  );
}
