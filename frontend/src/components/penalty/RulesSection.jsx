import { exchangeInfo } from "../../constants/exchanges";
import { formatNumber } from "../../utils/format";
import { freeRange, hasHistory, paise, slabRange } from "../../utils/penaltyFormat";
import Notice from "../common/Notice";

function consequence(slab, rules) {
  if (slab.from_otr < rules.cooling_off_otr) return "—";
  if (hasHistory(rules)) {
    return `Counts towards cooling-off (${rules.cooling_off_days} such days in ${rules.window_days} trading days → ${rules.cooling_off_minutes} minutes)`;
  }
  return `${rules.cooling_off_minutes}-minute cooling-off (no new orders) at next trading day open`;
}

/** One exchange's conditions and slab table. */
export default function RulesSection({ rules, showTitle }) {
  const info = exchangeInfo(rules.exchange);
  return (
    <section className="rules-section">
      {showTitle && <h4 className="section-title">{rules.exchange} rules</h4>}
      <Notice tone="warning"><strong>Estimate only.</strong> {rules.disclaimer}</Notice>
      <h4 className="section-title">Conditions</h4>
      <ol className="conditions">
        {rules.conditions.map((c) => <li key={c}>{c}</li>)}
        <li><strong>Orders counted ({info.ordersLabel}):</strong> {rules.orders_definition}</li>
        <li><strong>OTR:</strong> {info.ordersLabel} ÷ Total trades.</li>
      </ol>
      <div className="table-scroll">
        <table className="data-table compact">
          <thead><tr><th>Daily OTR</th><th>Charge per order</th><th>Other consequence</th></tr></thead>
          <tbody>
            <tr><td>{freeRange(rules)}</td><td>Nil</td><td>—</td></tr>
            {rules.slabs.map((s) => (
              <tr key={s.from_otr}>
                <td>{slabRange(s)}</td>
                <td>{paise(s.rate)}</td>
                <td>{consequence(s, rules)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ol className="conditions" start={rules.conditions.length + 3}>
        <li><strong>Estimate:</strong> {rules.methods.low.replace("50×", `${rules.free_otr}×`)}</li>
        <li><strong>Maximum (shown in the calculation only):</strong> {rules.methods.high}</li>
        <li><strong>User share:</strong> each user's share = user's {info.ordersLabel} ÷ member's {info.ordersLabel}, applied to the member's estimate.</li>
        {rules.min_daily_orders > 0 && <li><strong>Minimum activity:</strong> at least {formatNumber(rules.min_daily_orders)} orders that day.</li>}
      </ol>
      <p className="muted small">Source: {rules.source}</p>
    </section>
  );
}
