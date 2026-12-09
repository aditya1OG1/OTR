import { STATUS_ORDER, statusLabel } from "../../utils/format";

const STATUS_OPTIONS = ["", ...STATUS_ORDER];

export default function TraderFilters({ search, onSearch, status, onStatus, tm, onTm, tmOptions, memberLabel, onClear }) {
  return (
    <div className="filters">
      <input type="search" placeholder="Search name or ID" value={search}
        onChange={(e) => onSearch(e.target.value)} aria-label="Search traders" />
      <select value={status} onChange={(e) => onStatus(e.target.value)} aria-label="Filter by status">
        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{statusLabel(s) || "All statuses"}</option>)}
      </select>
      <select value={tm} onChange={(e) => onTm(e.target.value)} aria-label={`Filter by ${memberLabel}`}>
        <option value="">All {memberLabel}s</option>
        {tmOptions.map(([id, name]) => <option key={id} value={id}>{id} {name ? `· ${name}` : ""}</option>)}
      </select>
      {(search || status || tm) && (
        <button type="button" className="button ghost small" onClick={onClear}>Clear</button>
      )}
    </div>
  );
}
