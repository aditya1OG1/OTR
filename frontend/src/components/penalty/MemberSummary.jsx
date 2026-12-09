import { exchangeInfo } from "../../constants/exchanges";
import { formatNumber, formatOtr } from "../../utils/format";
import { hasHistory, memberCharge, rulesOf } from "../../utils/penaltyFormat";
import ExchangeBadge from "../common/ExchangeBadge";
import Panel from "../common/Panel";

function Flags({ e }) {
  return (
    <>
      {e.cooling_off && <span className="badge cooloff">Cooling-off risk</span>}
      {e.suspension_risk && <span className="badge critical">Suspension risk</span>}
    </>
  );
}

export default function MemberSummary({ members, rulesByExchange, showExchange }) {
  if (!members.length) return null;
  const rules = members.map((m) => rulesOf(rulesByExchange, m)).filter(Boolean);
  const showMin = rules.some((r) => r.min_daily_orders > 0);
  const showHistory = rules.some(hasHistory);
  const single = !showExchange && rules[0];
  const window = rules.find(hasHistory)?.window_days;
  return (
    <Panel title="Member-level estimate" subtitle="The exchange levies the charge on the trading member for the whole day">
      <div className="table-scroll">
        <table className="data-table compact">
          <thead>
            <tr>
              {showExchange && <th>Exchange</th>}
              <th>{single ? exchangeInfo(single.exchange).memberShort : "Member"}</th>
              <th>Trading day</th>
              {showMin && <th className="num">Total orders</th>}
              <th className="num">Orders for OTR</th>
              <th className="num">Trades</th>
              <th className="num">Member OTR</th>
              <th>Band</th>
              {showMin && <th>Min. orders</th>}
              {showHistory && <th title={`Within the last ${window} trading days`}>Last {window} days</th>}
              <th className="num">Est. charge</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const e = m.estimate;
              const r = rulesOf(rulesByExchange, m);
              return (
                <tr key={`${m.exchange}-${m.tm_id}-${m.trading_day}`} className="member-row">
                  {showExchange && <td><ExchangeBadge code={m.exchange} /></td>}
                  <td><span className="mono">{m.tm_id}</span>{m.tm_name && <div className="cell-sub">{m.tm_name}</div>}</td>
                  <td>{m.trading_day || "—"}</td>
                  {showMin && <td className="num">{formatNumber(r.min_daily_orders ? e.total_orders : null)}</td>}
                  <td className="num">{formatNumber(e.orders_for_otr)}</td>
                  <td className="num">{formatNumber(e.trades)}</td>
                  <td className="num strong">{formatOtr(e.otr)}</td>
                  <td>{e.band}<Flags e={e} /></td>
                  {showMin && (
                    <td>
                      {!r.min_daily_orders ? <span className="muted">None</span>
                        : e.eligible ? <span className="text-critical">Met</span> : <span className="text-normal">Not met</span>}
                    </td>
                  )}
                  {showHistory && (
                    <td className="small">
                      {e.history ? (
                        <>
                          <div>{r.cooling_off_otr}+: {e.history.cooling_off_days}/{r.cooling_off_days}</div>
                          <div>Charged: {e.history.penalised_days}/{r.suspension_after}</div>
                        </>
                      ) : "—"}
                    </td>
                  )}
                  <td className={`num strong ${e.chargeable ? "text-critical" : ""}`}>{memberCharge(e)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
