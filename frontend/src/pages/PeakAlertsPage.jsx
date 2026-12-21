import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import AlertFilters from "../components/alerts/AlertFilters";
import Notice from "../components/common/Notice";
import Pagination from "../components/common/Pagination";
import Panel from "../components/common/Panel";
import PageHeader from "../components/layout/PageHeader";
import PeakAlertList from "../components/peak/PeakAlertList";
import { useApiData } from "../hooks/useApiData";
import { PEAK_EVENTS } from "../utils/peakFormat";

const PAGE_SIZE = 25;
const EMPTY_FILTERS = { search: "", event_type: "", status: "", delivery: "", date_from: "", date_to: "" };

const toIsoStart = (date) => (date ? new Date(`${date}T00:00:00`).toISOString() : undefined);
const toIsoEnd = (date) => (date ? new Date(`${date}T23:59:59`).toISOString() : undefined);

export default function PeakAlertsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => ({ ...f, search })), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(0), [filters]);

  const { data, error, refresh, lastLoadedAt } = useApiData(
    () =>
      api.peakAlerts({
        search: filters.search,
        event_type: filters.event_type,
        status: filters.status,
        delivery: filters.delivery,
        date_from: toIsoStart(filters.date_from),
        date_to: toIsoEnd(filters.date_to),
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      }),
    { interval: 30000, deps: [filters, page] }
  );

  const total = data?.total ?? 0;
  const retry = async (alert) => {
    try {
      const result = await api.retryAlert(alert.id);
      setMessage(`Re-queued ${result.requeued} delivery(ies) for ${alert.user_name || alert.user_id}.`);
      refresh();
    } catch (err) {
      setMessage(`Retry failed: ${err.message}`);
    }
  };
  const clear = () => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
  };

  return (
    <>
      <PageHeader title="Peak margin alerts" lastLoadedAt={lastLoadedAt} onRefresh={refresh} />
      <Notice tone="critical">{error}</Notice>
      <Notice tone="info" onClose={() => setMessage("")}>{message}</Notice>
      <Panel fill title={`${total} alert${total === 1 ? "" : "s"}`}
        actions={<AlertFilters filters={filters} search={search} onSearch={setSearch}
          onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))} onClear={clear}
          events={PEAK_EVENTS} searchLabel="Search client, TM" />}>
        <PeakAlertList alerts={data?.items ?? []} onRetry={retry} emptyText="No peak margin alerts match the filters." />
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} onPage={setPage} />
      </Panel>
    </>
  );
}
