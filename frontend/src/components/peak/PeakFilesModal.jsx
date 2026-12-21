import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "../../api/endpoints";
import { useApiData } from "../../hooks/useApiData";
import { formatDateTime, formatRelative, formatShortDateTime } from "../../utils/format";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

const STATUS_TONE = { processed: "normal", duplicate: "neutral", rejected: "critical" };

export default function PeakFilesModal({ onClose }) {
  const { data, error } = useApiData(() => api.peakFiles());
  const fetch = data?.fetch;
  return (
    <Modal wide title="Peak margin files" onClose={onClose}>
      {fetch && (
        <p className="mb-3 text-xs text-muted-foreground">
          {fetch.enabled ? "Fetched from the MCX server" : "Automatic fetch is off (PEAK_MARGIN_ENABLED)"}
          {" · "}last check {formatRelative(fetch.last_poll_at)}{fetch.last_poll_message ? ` · ${fetch.last_poll_message}` : ""}
        </p>
      )}
      <Notice tone="critical">{error || (fetch?.last_error && `Last error ${formatDateTime(fetch.last_error_at)}: ${fetch.last_error}`)}</Notice>
      <div className="max-h-[60vh] overflow-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow><TableHead>File</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Received</TableHead><TableHead aria-label="Download" /></TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items ?? []).map((f) => (
              <TableRow key={f.id} data-row="peak-file">
                <TableCell className="font-mono text-xs">{f.file_name}<div className="font-sans text-muted-foreground">{f.message}</div></TableCell>
                <TableCell className="text-xs">{f.kind === "penalty" ? "Penalty" : `Snapshot ${f.snapshot_no ?? ""}`}</TableCell>
                <TableCell><Badge tone={STATUS_TONE[f.status] || "neutral"}>{f.status}</Badge></TableCell>
                <TableCell className="text-xs">{formatShortDateTime(f.processed_at)}<div className="text-muted-foreground">{f.source}</div></TableCell>
                <TableCell className="text-right">
                  {f.available && <Button asChild variant="ghost" size="icon-sm" aria-label="Download file"><a href={api.peakFileUrl(f.id)}><Download /></a></Button>}
                </TableCell>
              </TableRow>
            ))}
            {data && !data.items.length && <TableEmpty colSpan={5}>No peak margin files yet.</TableEmpty>}
          </TableBody>
        </Table>
      </div>
    </Modal>
  );
}
