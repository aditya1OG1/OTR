import { useState } from "react";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import RecentAlerts from "../components/dashboard/RecentAlerts";
import ReportCard from "../components/dashboard/ReportCard";
import SummaryCards from "../components/dashboard/SummaryCards";
import TraderDetailModal from "../components/dashboard/TraderDetailModal";
import TraderTable from "../components/dashboard/TraderTable";
import PageHeader from "../components/layout/PageHeader";
import { useApiData } from "../hooks/useApiData";
import { reportTimeText } from "../utils/reportTime";
import { mcxThresholds } from "../utils/format";

const REFRESH_MS = 15000;

export default function DashboardPage() {
  const { data, error, loading, refresh, lastLoadedAt } = useApiData(() => api.dashboard(), { interval: REFRESH_MS });
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const thresholds = mcxThresholds(data?.system);
  const asOf = reportTimeText(data?.report);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={asOf ? <>OTR figures as of <strong className="text-foreground">{asOf}</strong></> : "Waiting for the first MCX report"}
        lastLoadedAt={lastLoadedAt}
        onRefresh={refresh}
      />
      <Notice tone="critical">{error && `Could not load dashboard: ${error}`}</Notice>
      {data?.system?.warnings?.length > 0 && (
        <Notice tone="warning">
          <ul className="m-0 list-disc pl-4">{data.system.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Notice>
      )}
      {loading && !data ? (
        <p className="text-muted-foreground">Loading dashboard…</p>
      ) : (
        data && (
          <>
            <SummaryCards summary={data.summary} thresholds={thresholds} activeFilter={statusFilter} onSelect={setStatusFilter} />
            <div className="grid shrink-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <ReportCard report={data.report} />
              <RecentAlerts alerts={data.recent_alerts} thresholds={thresholds} />
            </div>
            <TraderTable traders={data.traders} statusFilter={statusFilter} onStatusFilter={setStatusFilter}
              onSelectTrader={setSelected} asOf={asOf} />
          </>
        )
      )}
      {selected && <TraderDetailModal trader={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
