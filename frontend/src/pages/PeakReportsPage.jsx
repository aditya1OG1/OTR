import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import PeakFileList, { groupByDay } from "../components/peak/PeakFileList";
import PeakReportView from "../components/peak/PeakReportView";
import UploadPanel from "../components/reports/UploadPanel";
import { useApiData } from "../hooks/useApiData";
import { formatDateTime, formatRelative } from "../utils/format";
import { PEAK_UPLOAD } from "./PeakPage";

export default function PeakReportsPage() {
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.peakFiles(), { interval: 60000 });
  const [selectedId, setSelectedId] = useState(null);
  const [upload, setUpload] = useState(false);
  const files = data?.items ?? [];
  // Default to the newest snapshot of the newest day.
  const newest = groupByDay(files.filter((f) => f.kind !== "penalty"))[0]?.[1].at(-1) || files[0];
  const selected = files.find((f) => f.id === selectedId) || newest;
  const fetch = data?.fetch;

  return (
    <>
      <PageHeader title="Peak margin reports" lastLoadedAt={lastLoadedAt} onRefresh={refresh}
        subtitle={fetch && (fetch.last_poll_at
          ? `Checked the MCX server ${formatRelative(fetch.last_poll_at)}${fetch.last_poll_message ? ` · ${fetch.last_poll_message}` : ""}`
          : "Snapshots and MCX penalty files, by date and time")}>
        <Button onClick={() => setUpload(true)}><Upload />Upload</Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      {fetch?.last_poll_status === "error" && (
        <Notice tone="critical">Peak margin fetch failed {formatDateTime(fetch.last_error_at)}: {fetch.last_error}</Notice>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
        <PeakFileList files={files} selectedId={selected?.id} onSelect={(f) => setSelectedId(f.id)} />
        {selected ? <PeakReportView key={selected.id} file={selected} />
          : <div className="grid flex-1 place-items-center rounded-xl border text-sm text-muted-foreground">Select a file to see the whole report.</div>}
      </div>
      {upload && <UploadPanel kind={PEAK_UPLOAD} onUploaded={refresh} onClose={() => setUpload(false)} />}
    </>
  );
}
