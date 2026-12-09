import { useRef, useState } from "react";
import { api } from "../../api/endpoints";
import Modal from "../common/Modal";
import Notice from "../common/Notice";
import { useExchange } from "../../context/ExchangeContext";

const FORMATS = {
  MCX: "MCX USER_REPORT files",
  NSE: "NSE FAO_ORDER_TO_TRADE_RATIO files",
  ALL: "MCX USER_REPORT and NSE FAO_ORDER_TO_TRADE_RATIO files",
};

const TONES = { processed: "info", duplicate: "warning", rejected: "critical" };

export default function UploadPanel({ onUploaded, onClose }) {
  const { exchange } = useExchange();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  const upload = async () => {
    if (!file) return;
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
    <Modal
      title="Upload report"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="button" onClick={onClose}>Close</button>
          <button type="button" className="button primary" onClick={upload} disabled={!file || busy}>
            {busy ? "Processing…" : "Upload & process"}
          </button>
        </>
      }
    >
      <p className="muted small" style={{ marginBottom: 10 }}>
        {FORMATS[exchange] || FORMATS.ALL} are recognised automatically and go through the same checks and alerts as fetched reports.
      </p>
      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input ref={inputRef} type="file" accept=".txt,.csv,.psv,.dat" onChange={(e) => setFile(e.target.files?.[0] || null)} aria-label="Report file" />
        <span className="muted small">{file ? `${file.name} · ${Math.ceil(file.size / 1024)} KB` : "or drop a file here"}</span>
      </div>
      {result && (
        <Notice tone={result.tone} onClose={() => setResult(null)}>
          <strong>{result.status.toUpperCase()}:</strong> {result.message}
          {result.errors.length > 0 && (
            <ul className="plain-list small">
              {result.errors.slice(0, 10).map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
        </Notice>
      )}
    </Modal>
  );
}
