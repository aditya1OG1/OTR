import { api } from "../../api/endpoints";
import { exchangeInfo, exchangeOf } from "../../constants/exchanges";
import { useApiData } from "../../hooks/useApiData";
import { formatDateTime, formatNumber, formatOtr, formatCharge } from "../../utils/format";
import { EventBadge, StatusBadge } from "../common/Badges";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

function Item({ label, children }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function OrderDetails({ trader }) {
  return (
    <>
      <Item label="Total orders">{formatNumber(trader.total_requests)}</Item>
      <Item label="Entry">{formatNumber(trader.total_entry)}</Item>
      <Item label="Modify">{formatNumber(trader.total_modify)}</Item>
      <Item label="Cancelled">{formatNumber(trader.cancelled)}</Item>
    </>
  );
}

function ChargeDetails({ charge, info }) {
  const h = charge.history;
  return (
    <>
      <Item label={`Member OTR (${info.memberShort} ${charge.tm_id})`}>{formatOtr(charge.member_otr)}</Item>
      <Item label="Est. member charge">{charge.chargeable ? formatCharge(charge.low) : "Nil"}</Item>
      <Item label={`This user's share (${(charge.share * 100).toFixed(1)}%)`}>
        {charge.chargeable ? formatCharge(charge.share_low) : "Nil"}
      </Item>
      {h && (
        <Item label={`Member, last ${h.window_days} trading days`}>
          <span className={charge.cooling_off ? "text-cooloff" : ""}>2000+ on {h.cooling_off_days} of 3 days</span>
          {" · "}
          <span className={charge.suspension_risk ? "text-critical" : ""}>charged {h.penalised_days} days (limit 10)</span>
        </Item>
      )}
    </>
  );
}

function AlertHistory({ data, error, loading }) {
  return (
    <>
      <h4>Alert history</h4>
      <Notice tone="critical">{error}</Notice>
      {loading && !data && <p className="muted">Loading…</p>}
      {data && (
        <ul className="timeline">
          {data.alerts.map((a) => (
            <li key={a.id}>
              <EventBadge eventType={a.event_type} />
              <span>{a.message}</span>
              <small className="muted">{formatDateTime(a.created_at)}</small>
            </li>
          ))}
          {!data.alerts.length && <li className="muted">No status changes recorded for this trader.</li>}
        </ul>
      )}
    </>
  );
}

export default function TraderDetailModal({ trader, onClose }) {
  const exchange = exchangeOf(trader);
  const info = exchangeInfo(exchange);
  const { data, error, loading } = useApiData(() => api.traderDetail(exchange, trader.tm_id, trader.user_id), {
    deps: [trader.key],
  });

  return (
    <Modal title={`${exchange} · ${trader.user_name || trader.user_id} · ${trader.tm_id}/${trader.user_id}`} onClose={onClose}>
      <dl className="details-grid compact">
        <Item label="Status"><StatusBadge status={trader.status} /></Item>
        <Item label="OTR"><span className="strong">{formatOtr(trader.otr)}</span></Item>
        <Item label="Previous status">{trader.previous_status || "—"}</Item>
        <Item label="In this status since">{formatDateTime(trader.status_since)}</Item>
        {info.detailed && <OrderDetails trader={trader} />}
        <Item label={`Orders for OTR (${info.ordersLabel})`}>{formatNumber(trader.final)}</Item>
        <Item label="Total trades">{formatNumber(trader.total_trades)}</Item>
        <Item label="Trade date">{trader.trade_date || "—"}</Item>
        {trader.charge && <ChargeDetails charge={trader.charge} info={info} />}
      </dl>
      {trader.charge && (
        <p className="muted small">
          Charge figures are estimates only, not an exchange bill. <a href="#/penalty">See the full calculation</a>.
        </p>
      )}
      <AlertHistory data={data} error={error} loading={loading} />
    </Modal>
  );
}
