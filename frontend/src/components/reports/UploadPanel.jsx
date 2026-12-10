import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { api } from "../../api/endpoints";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

const TONES = { processed: "info", duplicate: "warning", rejected: "critical" };
/** Only MCX reports are monitored; other exchanges' files are refused here. */
const MCX_FILE = /^USER_REPORT_/i;

export default function UploadPanel({ onUploaded, onClose }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);
  const notMcx = file && !MCX_FILE.test(file.name);

  const upload = async () => {
    if (!file || notMcx) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await api.uploadReport(file);
      setResult({ tone: TONES[response.status] || "info", status: response.status, message: response.message, errors: response.report?.errors || [] });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploaded?.();
    } catch (err) {
      setResult({ tone: "critical", status: "error", message: err.message, errors: [] });
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.[0]) setFile(event.dataTransfer.files[0]);
  };

  return (
    <Modal title="Upload MCX report" onClose={onClose}
      actions={
        <>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={upload} disabled={!file || notMcx || busy}><Upload />{busy ? "Processing…" : "Upload & process"}</Button>
        </>
      }>
      <p className="mb-3 text-xs text-muted-foreground">
        MCX USER_REPORT files go through the same checks and alerts as reports fetched from the MCX server.
      </p>
      <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
        className={cn("flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-input bg-secondary px-3 py-3", dragging && "border-primary bg-primary/10")}>
        <Input ref={inputRef} type="file" accept=".txt,.csv,.psv,.dat" className="h-8 w-auto flex-1 border-0 bg-transparent px-0 pt-1"
          onChange={(e) => setFile(e.target.files?.[0] || null)} aria-label="Report file" />
        <span className="text-xs text-muted-foreground">{file ? `${file.name} · ${Math.ceil(file.size / 1024)} KB` : "or drop a file here"}</span>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {notMcx && <Notice tone="warning">This is not an MCX USER_REPORT file. Only MCX reports are monitored.</Notice>}
        {result && (
          <Notice tone={result.tone} onClose={() => setResult(null)}>
            <strong>{result.status.toUpperCase()}:</strong> {result.message}
            {result.errors.length > 0 && <ul className="m-0 list-disc pl-4 text-xs">{result.errors.slice(0, 10).map((e) => <li key={e}>{e}</li>)}</ul>}
          </Notice>
        )}
      </div>
    </Modal>
  );
}
