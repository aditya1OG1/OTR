import { Fragment, useState } from "react";
import { DeliveryChip, EventBadge, StatusBadge } from "../common/Badges";
import ExchangeBadge from "../common/ExchangeBadge";
import { formatNumber, formatOtr, formatRelative, formatShortDateTime } from "../../utils/format";

function deliverySummary(deliveries = []) {
  const count = (status) => deliveries.filter((d) => d.status === status).length;
  const sent = count("sent");
  const failed = count("failed");
  const pending = count("pending");
  const active = deliveries.filter((d) => d.status !== "disabled").length;
  if (!active) return { text: "Notifications off", tone: "faint" };
  const parts = [];
  if (sent) parts.push(`${sent} sent`);
  if (pending) parts.push(`${pending} pending`);
  if (failed) parts.push(`${failed} failed`);
  const skipped = count("skipped");
  if (skipped) parts.push(`${skipped} skipped`);
  return { text: parts.join(" · "), tone: failed ? "text-critical" : pending ? "text-warning" : "text-normal" };
}

function orderBreakdown(alert) {
  if (alert.total_entry == null) return undefined;
  return `Entry ${formatNumber(alert.total_entry)} · Modify ${formatNumber(alert.total_modify)} · Cancelled ${formatNumber(alert.cancelled)}`;
}

export default function AlertList({ alerts, onRetry, showExchange, emptyText = "No alerts recorded." }) {
  const [open, setOpen] = useState(null);

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Trader</th>
            <th>ID</th>
            <th>Alert</th>
            <th>Status change</th>
            <th className="num">OTR</th>
            <th className="num">Orders</th>
            <th className="num">Trades</th>
            <th>Notifications</th>
            <th className="actions" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => {
            const summary = deliverySummary(alert.deliveries);
            const canRetry = onRetry && alert.deliveries?.some((d) => d.status === "failed" || d.status === "skipped");
            const expanded = open === alert.id;
            return (
              <Fragment key={alert.id}>
                <tr className={`clickable row-${(alert.status || "").toLowerCase()}`} onClick={() => setOpen(expanded ? null : alert.id)}>
                  <td title={alert.created_at}>
                    <div>{formatShortDateTime(alert.created_at)}</div>
                    <div className="cell-sub">{formatRelative(alert.created_at)}</div>
                  </td>
                  <td>
                    <div className="cell-title">{alert.user_name || "Unknown trader"}</div>
                    <div className="cell-sub">{alert.tm_name}</div>
                  </td>
                  <td className="mono">{showExchange && <ExchangeBadge item={alert} />} {alert.tm_id}/{alert.user_id}</td>
                  <td><EventBadge eventType={alert.event_type} /></td>
                  <td>
                    <span className="status-change">
                      {alert.previous_status ? <StatusBadge status={alert.previous_status} /> : <span className="faint small">NEW</span>}
                      <span className="faint">→</span>
                      <StatusBadge status={alert.status} />
                    </span>
                  </td>
                  <td className="num">
                    <span className={`otr-value ${alert.status}`}>{formatOtr(alert.otr)}</span>
                    {alert.previous_otr != null && <div className="cell-sub">was {formatOtr(alert.previous_otr)}</div>}
                  </td>
                  <td className="num" title={orderBreakdown(alert)}>
                    {formatNumber(alert.total_requests ?? alert.final)}
                    {alert.previous_total_requests != null && <div className="cell-sub">was {formatNumber(alert.previous_total_requests)}</div>}
                  </td>
                  <td className="num">
                    {formatNumber(alert.total_trades)}
                    {alert.previous_total_trades != null && <div className="cell-sub">was {formatNumber(alert.previous_total_trades)}</div>}
                  </td>
                  <td className={`small ${summary.tone}`}>{summary.text}</td>
                  <td className="actions" onClick={(e) => e.stopPropagation()}>
                    {canRetry && (
                      <button type="button" className="button small" onClick={() => onRetry(alert)}>Retry</button>
                    )}
                    <button type="button" className="icon-button" aria-label={expanded ? "Hide details" : "Show details"} onClick={() => setOpen(expanded ? null : alert.id)}>
                      {expanded ? "▴" : "▾"}
                    </button>
                  </td>
                </tr>
                {expanded && (
                  <tr className="detail-row">
                    <td colSpan={10}>
                      <div className="detail-grid">
                        <div><span className="detail-label">Message</span>{alert.message}</div>
                        <div><span className="detail-label">Trade date</span>{alert.trade_date || "—"}</div>
                        <div>
                          <span className="detail-label">Orders</span>
                          {alert.total_requests != null
                            ? <>{formatNumber(alert.total_requests)} total · Entry {formatNumber(alert.total_entry)} · Modify {formatNumber(alert.total_modify)} · Cancelled {formatNumber(alert.cancelled)} · Final {formatNumber(alert.final)}</>
                            : <>Orders for OTR {formatNumber(alert.final)}</>}
                        </div>
                        <div><span className="detail-label">Report</span><span className="mono">{alert.source_file || "—"}</span></div>
                        <div>
                          <span className="detail-label">Deliveries</span>
                          <span className="chips">
                            {(alert.deliveries || []).map((d) => <DeliveryChip key={`${d.channel}-${d.audience}`} delivery={d} />)}
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {!alerts.length && (
            <tr><td colSpan={10} className="empty-state">{emptyText}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
