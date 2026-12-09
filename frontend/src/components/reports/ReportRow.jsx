import { Fragment } from "react";
import { api } from "../../api/endpoints";
import { formatBytes, formatOtr, formatRelative, formatShortDateTime } from "../../utils/format";
import ExchangeBadge from "../common/ExchangeBadge";
import { SOURCE_LABEL, STATUS_TONE, fileType } from "./reportLabels";

function Problems({ report, expanded, onToggle }) {
  const errors = report.errors?.length || 0;
  const warnings = report.warnings?.length || 0;
  if (!errors && !warnings) return null;
  const label = errors ? `${errors} error${errors > 1 ? "s" : ""}` : `${warnings} warning${warnings > 1 ? "s" : ""}`;
  return <span className="link-button" onClick={onToggle}>{expanded ? "Hide" : label}</span>;
}

export default function ReportRow({ report: r, showExchange, expanded, onToggle, onInfo }) {
  const notes = [...(r.errors || []), ...(r.warnings || [])];
  return (
    <Fragment>
      <tr className={notes.length ? "clickable" : ""} onClick={() => notes.length && onToggle()}>
        <td>
          <div className="file-cell">
            <span className={`file-icon ${r.status}`}>{fileType(r.file_name)}</span>
            <div className="file-text">
              <div className="mono" title={r.file_name}>{r.file_name}</div>
              <div className="cell-sub">{showExchange && r.exchange && <ExchangeBadge code={r.exchange} />} {formatBytes(r.size)}</div>
            </div>
          </div>
        </td>
        <td>{r.trade_dates?.join(", ") || "—"}</td>
        <td className="num">{r.row_count || "—"}</td>
        <td className="num">
          {r.max_otr != null ? <span className={`otr-value ${r.max_otr_status}`}>{formatOtr(r.max_otr)}</span> : "—"}
        </td>
        <td className="num">{r.alerts_created ?? "—"}</td>
        <td>
          <span className={`badge ${STATUS_TONE[r.status] || "neutral"}`}>{r.status}</span>
          <Problems report={r} expanded={expanded} onToggle={onToggle} />
          <div className="cell-sub">{SOURCE_LABEL[r.source] || r.source}</div>
        </td>
        <td title={r.processed_at}>
          <div>{formatShortDateTime(r.processed_at)}</div>
          <div className="cell-sub">{formatRelative(r.processed_at)}</div>
        </td>
        <td className="actions" onClick={(e) => e.stopPropagation()}>
          <span className="row-actions">
            <button type="button" className="info-button" title="Where this file came from" aria-label="Report details" onClick={onInfo}>i</button>
            {r.available
              ? <a className="button small" href={api.reportDownloadUrl(r.id)} download>Download</a>
              : <span className="faint small" title="Removed by the retention policy">Expired</span>}
          </span>
        </td>
      </tr>
      {expanded && (
        <tr className="error-row">
          <td colSpan={8}>
            <ul className="plain-list small">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
