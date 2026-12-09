import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import AlertFilters from "../components/alerts/AlertFilters";
import AlertList from "../components/alerts/AlertList";
import Notice from "../components/common/Notice";
import Pagination from "../components/common/Pagination";
import Panel from "../components/common/Panel";
import PageHeader from "../components/layout/PageHeader";
import { useExchange } from "../context/ExchangeContext";
import { useApiData } from "../hooks/useApiData";

const PAGE_SIZE = 25;
const EMPTY_FILTERS = { search: "", event_type: "", status: "", delivery: "", date_from: "", date_to: "" };

const toIsoStart = (date) => (date ? new Date(`${date}T00:00:00`).toISOString() : undefined);
const toIsoEnd = (date) => (date ? new Date(`${date}T23:59:59`).toISOString() : undefined);

export default function AlertsPage() {
  const { exchange, param, isAll } = useExchange();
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
      api.alerts(param, {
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
      <PageHeader title={isAll ? "Alerts" : `${exchange} alerts`} lastLoadedAt={lastLoadedAt} onRefresh={refresh} />
      <Notice tone="critical">{error}</Notice>
      <Notice tone="info" onClose={() => setMessage("")}>{message}</Notice>
      <Panel className="fill">
        <div className="toolbar">
          <span className="toolbar-title">{total} alert{total === 1 ? "" : "s"}</span>
          <span className="spacer" />
          <AlertFilters filters={filters} search={search} onSearch={setSearch}
            onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))} onClear={clear} />
        </div>
        <AlertList alerts={data?.items ?? []} onRetry={retry} showExchange={isAll} emptyText="No alerts match the filters." />
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} onPage={setPage} />
      </Panel>
    </>
  );
}
