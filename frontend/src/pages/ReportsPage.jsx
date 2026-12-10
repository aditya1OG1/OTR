import { useState } from "react";
import { Download, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import ActivityBar from "../components/reports/ActivityBar";
import FetchOverview from "../components/reports/FetchOverview";
import ReportHistory from "../components/reports/ReportHistory";
import UploadPanel from "../components/reports/UploadPanel";
import { useApiData } from "../hooks/useApiData";

export default function ReportsPage() {
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.reports(), { interval: 10000 });
  const [checking, setChecking] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const fetch = data?.fetch;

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
      <PageHeader title="Reports" lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        <Button variant="outline" disabled={checking || !fetch?.running} onClick={checkNow}>
          <RefreshCw className={checking ? "animate-spin" : undefined} />{checking ? "Requesting…" : "Check MCX now"}
        </Button>
        <Button variant="outline" onClick={() => setUploadOpen(true)}><Upload />Upload report</Button>
        <Button asChild><a href={api.latestReportUrl()} download><Download />Download latest</a></Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      {fetch && (
        <>
          <FetchOverview fetch={fetch} />
          <ActivityBar current={fetch.current_fetch} />
          {fetch.last_poll_status === "error" && <Notice tone="critical">Last MCX check failed: {fetch.last_error}</Notice>}
          {fetch.last_poll_status === "not_configured" && <Notice tone="warning">{fetch.last_poll_message}</Notice>}
        </>
      )}
      <ReportHistory reports={data?.items ?? []} />
      {uploadOpen && <UploadPanel onUploaded={refresh} onClose={() => setUploadOpen(false)} />}
    </>
  );
}
