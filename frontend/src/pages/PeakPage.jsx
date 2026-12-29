import { useState } from "react";
import { FolderOpen, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import SimpleSelect from "../components/common/SimpleSelect";
import PageHeader from "../components/layout/PageHeader";
import ClientDetailModal from "../components/peak/ClientDetailModal";
import ClientTable from "../components/peak/ClientTable";
import PeakFilesModal from "../components/peak/PeakFilesModal";
import PeakStats from "../components/peak/PeakStats";
import UploadPanel from "../components/reports/UploadPanel";
import { useApiData } from "../hooks/useApiData";
import { formatDateTime } from "../utils/format";
import { formatDay, shownSnapshot, snapshotText } from "../utils/peakFormat";

export const PEAK_UPLOAD = {
  title: "Upload peak margin file",
  intro: "MCX_PeakMargin snapshot or Penalty_MCXCCL file. Manual uploads update the figures but send no alerts.",
  accept: ".csv",
  pattern: /PeakMargin|^Penalty_MCXCCL/i,
  patternMessage: "This is not an MCX peak margin (MCX_PeakMargin…) or penalty (Penalty_MCXCCL…) file.",
  send: (file) => api.uploadPeakFile(file),
};

export default function PeakPage() {
  const [day, setDay] = useState("");
  const [snapshot, setSnapshot] = useState("");
  const { data, error, loading, refresh, lastLoadedAt } = useApiData(() => api.peak(day || undefined, snapshot || undefined),
    { interval: 30000, deps: [day, snapshot] });
  const [client, setClient] = useState(null);
  const [upload, setUpload] = useState(false);
  const [files, setFiles] = useState(false);
  const last = shownSnapshot(data);
  const fetch = data?.fetch;

  return (
    <>
      <PageHeader title="Peak margin" lastLoadedAt={lastLoadedAt} onRefresh={refresh}
        subtitle={data?.day ? <>Margin as of <strong className="text-foreground">{snapshotText(data.day, last)}</strong></> : undefined}>
        {data?.days?.length > 0 && (
          <SimpleSelect value={day || data.day} onChange={(d) => { setDay(d); setSnapshot(""); }} aria-label="Trading day" className="w-36"
            options={data.days.map((d) => [d, formatDay(d)])} />
        )}
        <Button variant="outline" onClick={() => setFiles(true)}><FolderOpen />Files</Button>
        <Button onClick={() => setUpload(true)}><Upload />Upload</Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      {fetch?.last_error && fetch.last_poll_status === "error" && (
        <Notice tone="critical">Peak margin fetch failed {formatDateTime(fetch.last_error_at)}: {fetch.last_error}</Notice>
      )}
      {data && !data.enabled && <Notice tone="warning">Automatic peak margin fetch is off. Set PEAK_MARGIN_ENABLED=true to fetch files from the MCX server.</Notice>}
      {loading && !data && <p className="text-muted-foreground">Loading…</p>}
      {data && !data.day && (
        <Notice tone="info">No peak margin files processed yet. Files are fetched from the MCX server's dated folders, or upload one.</Notice>
      )}
      {data?.day && data.totals && (
        <>
          <PeakStats data={data} />
          <ClientTable key={data.day} clients={data.clients} snapshots={data.snapshots} snapshot={data.snapshot}
            onSnapshot={setSnapshot} onOpen={setClient} />
        </>
      )}
      {client && <ClientDetailModal row={client} day={data.day} onClose={() => setClient(null)} />}
      {upload && <UploadPanel kind={PEAK_UPLOAD} onUploaded={refresh} onClose={() => setUpload(false)} />}
      {files && <PeakFilesModal onClose={() => setFiles(false)} />}
    </>
  );
}
