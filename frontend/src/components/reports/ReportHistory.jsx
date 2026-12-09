import { useMemo, useState } from "react";
import Panel from "../common/Panel";
import ReportInfoModal from "./ReportInfoModal";
import ReportRow from "./ReportRow";

const TABS = [
  ["all", "All"],
  ["processed", "Processed"],
  ["rejected", "Rejected"],
];
const HEADINGS = ["File", "Trade date", "Traders", "Highest OTR", "Alerts", "Status", "Received"];
const NUMERIC = new Set(["Traders", "Highest OTR", "Alerts"]);

export default function ReportHistory({ reports, showExchange }) {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [info, setInfo] = useState(null);

  const counts = useMemo(() => ({
    all: reports.length,
    processed: reports.filter((r) => r.status === "processed").length,
    rejected: reports.filter((r) => r.status === "rejected").length,
  }), [reports]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) =>
      (tab === "all" || r.status === tab) &&
      (!q || [r.file_name, r.remote_path, r.exchange, ...(r.trade_dates || [])].some((v) => (v || "").toLowerCase().includes(q)))
    );
  }, [reports, tab, query]);

  return (
    <Panel className="fill">
      <div className="toolbar">
        <span className="toolbar-title">Report history</span>
        <div className="tabs" role="tablist" aria-label="Report status">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
              {label}<span className="count">{counts[key]}</span>
            </button>
          ))}
        </div>
        <span className="spacer" />
        <input type="search" placeholder="Search file name or date" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search reports" />
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {HEADINGS.map((h) => <th key={h} className={NUMERIC.has(h) ? "num" : undefined}>{h}</th>)}
              <th className="actions" aria-label="Download" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <ReportRow key={r.sha256} report={r} showExchange={showExchange} expanded={expanded === r.sha256}
                onToggle={() => setExpanded(expanded === r.sha256 ? null : r.sha256)} onInfo={() => setInfo(r)} />
            ))}
            {!rows.length && (
              <tr><td colSpan={8} className="empty-state">{reports.length ? "No reports match the filter." : "No reports received yet."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {info && <ReportInfoModal report={info} onClose={() => setInfo(null)} />}
    </Panel>
  );
}
