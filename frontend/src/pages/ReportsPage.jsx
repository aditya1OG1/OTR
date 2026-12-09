import { useState } from "react";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import ActivityBar from "../components/reports/ActivityBar";
import FetchOverview from "../components/reports/FetchOverview";
import InboxOverview from "../components/reports/InboxOverview";
import ReportHistory from "../components/reports/ReportHistory";
import UploadPanel from "../components/reports/UploadPanel";
import { useExchange } from "../context/ExchangeContext";
import { useApiData } from "../hooks/useApiData";

function McxFetch({ fetch }) {
  return (
    <>
      <FetchOverview fetch={fetch} />
      <ActivityBar current={fetch.current_fetch} />
      {fetch.last_poll_status === "error" && <Notice tone="critical">Last MCX check failed: {fetch.last_error}</Notice>}
      {fetch.last_poll_status === "not_configured" && <Notice tone="warning">{fetch.last_poll_message}</Notice>}
    </>
  );
}

export default function ReportsPage() {
  const { exchange, param, isAll } = useExchange();
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.reports(param), { interval: 10000 });
  const [checking, setChecking] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const fetch = data?.fetch;
  const showMcx = isAll || exchange === "MCX";

  const checkNow = async () => {
    setChecking(true);
    try {
      await api.pollNow();
      setMessage({ tone: "info", text: "Check requested. The worker starts it within a few seconds." });
      refresh();
    } catch (err) {
      setMessage({ tone: "critical", text: err.message });
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <PageHeader title={isAll ? "Reports" : `${exchange} reports`} lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        {showMcx && (
          <button type="button" className="button" disabled={checking || !fetch?.running} onClick={checkNow}>
            {checking ? "Requesting…" : "Check MCX now"}
          </button>
        )}
        <button type="button" className="button" onClick={() => setUploadOpen(true)}>Upload report</button>
        {!isAll && <a className="button primary" href={api.latestReportUrl(exchange)} download>Download latest {exchange}</a>}
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      {fetch && showMcx && <McxFetch fetch={fetch} />}
      {fetch && !showMcx && <InboxOverview inbox={fetch.inbox} running={fetch.running} exchange={exchange} />}
      <ReportHistory reports={data?.items ?? []} showExchange={isAll} />
      {uploadOpen && <UploadPanel onUploaded={refresh} onClose={() => setUploadOpen(false)} />}
    </>
  );
}
