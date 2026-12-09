import { ALL } from "../../constants/exchanges";
import { formatDateTime, formatNumber, formatRelative } from "../../utils/format";
import ExchangeBadge from "../common/ExchangeBadge";
import Panel from "../common/Panel";

const EXCHANGES = ["MCX", "NSE", "BSE"];

function SingleReport({ report }) {
  if (!report) return <p className="empty-state">No report processed yet.</p>;
  return (
    <dl className="details-grid">
      <div className="wide">
        <dt>File</dt>
        <dd className="mono" title={report.file_name}>{report.file_name}</dd>
      </div>
      <div className="wide">
        <dt>Processed</dt>
        <dd>{formatDateTime(report.processed_at)} <span className="muted">({formatRelative(report.processed_at)})</span></dd>
      </div>
    </dl>
  );
}

function ExchangeReports({ reportsByExchange = {}, byExchange = {} }) {
  return (
    <table className="data-table compact">
      <thead><tr><th>Exchange</th><th>Latest file</th><th>Received</th><th className="num">Traders</th></tr></thead>
      <tbody>
        {EXCHANGES.map((code) => {
          const report = reportsByExchange[code];
          return (
            <tr key={code}>
              <td><ExchangeBadge code={code} /></td>
              <td className="mono ellipsis" title={report?.file_name}>{report?.file_name || <span className="faint">No report yet</span>}</td>
              <td>{report ? formatRelative(report.processed_at) : "—"}</td>
              <td className="num">{formatNumber(byExchange[code]?.total ?? 0)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function ReportCard({ exchange, report, reportsByExchange, byExchange }) {
  return (
    <Panel title={exchange === ALL ? "Latest reports" : `Latest ${exchange} report`} className="report-card fill">
      {exchange === ALL
        ? <ExchangeReports reportsByExchange={reportsByExchange} byExchange={byExchange} />
        : <SingleReport report={report} />}
    </Panel>
  );
}
