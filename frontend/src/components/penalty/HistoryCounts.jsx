/** Counts over the rolling window (NSE): cooling-off days and charged days, including today. */
export default function HistoryCounts({ estimate, rules }) {
  const h = estimate.history;
  if (!h) return <span className="muted">No history yet.</span>;
  return (
    <div className="history-counts">
      <span className={estimate.cooling_off ? "text-cooloff" : ""}>
        OTR {rules.cooling_off_otr}+ on <strong>{h.cooling_off_days}</strong> day{h.cooling_off_days === 1 ? "" : "s"} (cooling-off at {rules.cooling_off_days})
      </span>
      <span className={estimate.suspension_risk ? "text-critical" : ""}>
        Charged on <strong>{h.penalised_days}</strong> day{h.penalised_days === 1 ? "" : "s"} (suspension above {rules.suspension_after})
      </span>
      <span className="muted small">
        {h.days_with_data} of the last {rules.window_days} trading days have a report{h.first_day ? `, from ${h.first_day}` : ""}.
      </span>
    </div>
  );
}
