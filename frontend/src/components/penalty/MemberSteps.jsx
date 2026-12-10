import { cn } from "@/lib/utils";
import { formatNumber, formatOtr } from "../../utils/format";
import { coolingOffText, memberCharge } from "../../utils/penaltyFormat";
import { Steps } from "./CalcStep";
import SlabTable from "./SlabTable";

export default function MemberSteps({ member, rules }) {
  const e = member.estimate;
  const t = member.totals;
  const steps = [
    {
      label: "Orders for OTR (Final), all users of the member",
      body: (
        <span className="font-mono text-xs">
          Entry&gt;1 {formatNumber(t.entry_gt_1)} + Modify&gt;1 {formatNumber(t.modify_gt_1)} + Cancelled {formatNumber(t.cancelled)} = <strong>{formatNumber(t.final)}</strong>
        </span>
      ),
    },
    {
      label: "Member OTR",
      body: (
        <>
          <span className="font-mono text-xs">{formatNumber(e.orders_for_otr)} ÷ {formatNumber(e.trades)} trades = <strong>{formatOtr(e.otr)}</strong></span>
          <span className="text-muted-foreground"> → {e.band}</span>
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
    { label: `Free orders (${rules.free_otr} × trades)`, body: <span className="font-mono text-xs">{rules.free_otr} × {formatNumber(e.trades)} = {formatNumber(e.free_orders)}</span> },
    { label: "Charge by slab", body: <SlabTable estimate={e} /> },
    {
      label: "Estimated member charge",
      body: (
        <>
          <strong className={cn(e.chargeable ? "text-critical" : "text-normal")}>{memberCharge(e)}</strong>
          {e.reason && <span className="text-muted-foreground"> · {e.reason}</span>}
          {e.cooling_off && <div className="text-cooloff">{coolingOffText(rules)}</div>}
        </>
      ),
    },
  );
  return <Steps steps={steps} />;
}
