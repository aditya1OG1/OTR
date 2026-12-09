import ExchangeBadge from "../common/ExchangeBadge";
import Panel from "../common/Panel";
import { EventBadge } from "../common/Badges";
import { bandRange, formatNumber, formatOtr } from "../../utils/format";

export default function RecentAlerts({ alerts, thresholds, showExchange }) {
  return (
    <Panel className="fill" title="Recent alerts" actions={<a href="#/alerts" className="button ghost small">View all</a>}>
      <div className="table-scroll">
        <table className="data-table compact">
          <thead>
            <tr><th>Name</th><th>Alert</th><th>ID</th><th className="num">OTR</th><th className="num">Orders</th><th className="num">Trades</th><th>Range</th></tr>
          </thead>
          <tbody>
            {(alerts || []).map((a) => (
              <tr key={a.id} title={a.message}>
                <td className="cell-title">{a.user_name || a.user_id}</td>
                <td><EventBadge eventType={a.event_type} /></td>
                <td className="mono">{showExchange && <ExchangeBadge item={a} />} {a.tm_id}/{a.user_id}</td>
                <td className="num"><span className={`otr-value ${a.status}`}>{formatOtr(a.otr)}</span></td>
                <td className="num">{formatNumber(a.total_requests)}</td>
                <td className="num">{formatNumber(a.total_trades)}</td>
                <td>{bandRange(a.status, thresholds) || a.status}</td>
              </tr>
            ))}
            {!alerts?.length && (
              <tr><td colSpan={7} className="empty-state">No status changes recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
