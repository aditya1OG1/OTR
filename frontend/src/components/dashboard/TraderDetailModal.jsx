import { api } from "../../api/endpoints";
import { useApiData } from "../../hooks/useApiData";
import { formatCharge, formatDateTime, formatNumber, formatOtr } from "../../utils/format";
import { formatReportTime } from "../../utils/reportTime";
import { EventBadge, OtrValue, StatusBadge } from "../common/Badges";
import { Detail, DetailGrid, SectionTitle } from "../common/Details";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

function ChargeDetails({ charge }) {
  return (
    <>
      <Detail label={`Member OTR (TM ${charge.tm_id})`}>{formatOtr(charge.member_otr)}</Detail>
      <Detail label="Est. member charge">{charge.chargeable ? formatCharge(charge.low) : "Nil"}</Detail>
      <Detail label={`This user's share (${(charge.share * 100).toFixed(1)}%)`}>
        {charge.chargeable ? formatCharge(charge.share_low) : "Nil"}
      </Detail>
      {charge.cooling_off && <Detail label="Cooling-off"><span className="text-cooloff">Risk at next trading day open</span></Detail>}
    </>
  );
}

function AlertHistory({ data, error, loading }) {
  return (
    <>
      <SectionTitle>Alert history</SectionTitle>
      <Notice tone="critical">{error}</Notice>
      {loading && !data && <p className="text-muted-foreground">Loading…</p>}
      {data && (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {data.alerts.map((a) => (
            <li key={a.id} className="grid grid-cols-[100px_1fr] items-start gap-x-3 gap-y-0.5">
              <EventBadge eventType={a.event_type} />
              <span className="text-sm">{a.message}</span>
              <small className="col-start-2 text-xs text-muted-foreground">{formatDateTime(a.created_at)}</small>
            </li>
          ))}
          {!data.alerts.length && <li className="text-muted-foreground">No status changes recorded for this trader.</li>}
        </ul>
      )}
    </>
  );
}

export default function TraderDetailModal({ trader, onClose }) {
  const { data, error, loading } = useApiData(() => api.traderDetail(trader.tm_id, trader.user_id), { deps: [trader.key] });

  return (
    <Modal title={`${trader.user_name || trader.user_id} · ${trader.tm_id}/${trader.user_id}`} onClose={onClose}>
      <DetailGrid>
        <Detail label="Status"><StatusBadge status={trader.status} /></Detail>
        <Detail label="OTR"><OtrValue value={trader.otr} status={trader.status} /></Detail>
        <Detail label="Previous status">{trader.previous_status || "—"}</Detail>
        <Detail label="In this status since">{formatDateTime(trader.status_since)}</Detail>
        <Detail label="Total orders">{formatNumber(trader.total_requests)}</Detail>
        <Detail label="Entry">{formatNumber(trader.total_entry)}</Detail>
        <Detail label="Modify">{formatNumber(trader.total_modify)}</Detail>
        <Detail label="Cancelled">{formatNumber(trader.cancelled)}</Detail>
        <Detail label="Orders for OTR (Final)">{formatNumber(trader.final)}</Detail>
        <Detail label="Total trades">{formatNumber(trader.total_trades)}</Detail>
        <Detail label="OTR as of">{formatReportTime(trader.trade_date)}</Detail>
        {trader.charge && <ChargeDetails charge={trader.charge} />}
      </DetailGrid>
      {trader.charge && (
        <p className="mt-3 text-xs text-muted-foreground">
          Charge figures are estimates only, not an MCX bill. <a className="text-primary" href="#/penalty">See the full calculation</a>.
        </p>
      )}
      <AlertHistory data={data} error={error} loading={loading} />
    </Modal>
  );
}
