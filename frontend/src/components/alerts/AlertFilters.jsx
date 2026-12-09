const EVENTS = [
  ["CAUTION", "Caution"], ["WARNING", "Warning"], ["CRITICAL", "Critical"], ["COOLING_OFF", "Cooling-off"],
  ["RISING", "Rising"], ["STILL_HIGH", "Reduced, still high"], ["DOWNGRADE", "Downgrade"], ["RECOVERY", "Recovery"],
];
const DELIVERIES = [["sent", "Sent"], ["pending", "Pending"], ["failed", "Failed"], ["not_sent", "Not sent"]];

export default function AlertFilters({ filters, search, onSearch, onChange, onClear }) {
  const set = (key) => (event) => onChange(key, event.target.value);
  return (
    <div className="filters">
      <input type="search" placeholder="Search trader, TM, user" value={search}
        onChange={(e) => onSearch(e.target.value)} aria-label="Search alerts" />
      <select value={filters.event_type} onChange={set("event_type")} aria-label="Event type">
        <option value="">All events</option>
        {EVENTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <select value={filters.delivery} onChange={set("delivery")} aria-label="Delivery state">
        <option value="">Any delivery</option>
        {DELIVERIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <input type="date" value={filters.date_from} onChange={set("date_from")} aria-label="From date" />
      <input type="date" value={filters.date_to} onChange={set("date_to")} aria-label="To date" />
      <button type="button" className="button ghost small" onClick={onClear}>Clear</button>
    </div>
  );
}
