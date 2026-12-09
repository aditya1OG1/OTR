import { formatDateTime } from "../../utils/format";

export default function PageHeader({ title, subtitle, lastLoadedAt, onRefresh, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="page-header-actions">
        {lastLoadedAt && <span className="muted small">Refreshed {formatDateTime(lastLoadedAt)}</span>}
        {children}
        {onRefresh && (
          <button type="button" className="button" onClick={onRefresh}>
            Refresh
          </button>
        )}
      </div>
    </header>
  );
}
