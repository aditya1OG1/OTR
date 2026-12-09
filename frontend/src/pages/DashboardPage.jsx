import { useState } from "react";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import RecentAlerts from "../components/dashboard/RecentAlerts";
import ReportCard from "../components/dashboard/ReportCard";
import SummaryCards from "../components/dashboard/SummaryCards";
import TraderDetailModal from "../components/dashboard/TraderDetailModal";
import TraderTable from "../components/dashboard/TraderTable";
import PageHeader from "../components/layout/PageHeader";
import { useExchange } from "../context/ExchangeContext";
import { useApiData } from "../hooks/useApiData";
import { thresholdsFor } from "../utils/thresholds";

const REFRESH_MS = 15000;

export default function DashboardPage() {
  const { exchange, param, isAll } = useExchange();
  const { data, error, loading, refresh, lastLoadedAt } = useApiData(() => api.dashboard(param), { interval: REFRESH_MS });
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const thresholds = thresholdsFor(data?.system, exchange);

  return (
    <>
      <PageHeader title={isAll ? "Dashboard" : `${exchange} dashboard`} lastLoadedAt={lastLoadedAt} onRefresh={refresh} />
      <Notice tone="critical">{error && `Could not load dashboard: ${error}`}</Notice>
      {data?.system?.warnings?.length > 0 && (
        <Notice tone="warning">
          <ul className="plain-list">{data.system.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Notice>
      )}
      {loading && !data ? (
        <p className="muted">Loading dashboard…</p>
      ) : (
        data && (
          <>
            <SummaryCards summary={data.summary} thresholds={thresholds} activeFilter={statusFilter} onSelect={setStatusFilter} />
            <div className="two-column dash-top">
              <ReportCard exchange={exchange} report={data.report} reportsByExchange={data.reports_by_exchange}
                byExchange={data.by_exchange} />
              <RecentAlerts alerts={data.recent_alerts} thresholds={thresholds} showExchange={isAll} />
            </div>
            <TraderTable traders={data.traders} exchange={exchange} statusFilter={statusFilter}
              onStatusFilter={setStatusFilter} onSelectTrader={setSelected} />
          </>
        )
      )}
      {selected && <TraderDetailModal trader={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
