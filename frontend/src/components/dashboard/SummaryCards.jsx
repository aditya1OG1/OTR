import { bandRange, formatNumber } from "../../utils/format";

const CARDS = [
  { key: "total", label: "Total traders", tone: "neutral", filter: "" },
  { key: "normal", label: "Normal", tone: "normal", filter: "NORMAL" },
  { key: "caution", label: "Caution", tone: "caution", filter: "CAUTION" },
  { key: "warning", label: "Warning", tone: "warning", filter: "WARNING" },
  { key: "critical", label: "Critical", tone: "critical", filter: "CRITICAL" },
  { key: "cooling_off", label: "Cooling-off", tone: "cooloff", filter: "COOLING_OFF" },
];

export default function SummaryCards({ summary, thresholds, activeFilter, onSelect }) {
  return (
    <section className="summary-grid">
      {CARDS.map((card) => (
        <button
          type="button"
          key={card.key}
          className={`summary-card ${card.tone} ${activeFilter === card.filter ? "selected" : ""}`}
          onClick={() => onSelect(card.filter)}
          aria-pressed={activeFilter === card.filter}
        >
          <span className="summary-text">
            <span className="summary-label">{card.label}</span>
            <small>{card.filter ? bandRange(card.filter, thresholds) : "In latest reports"}</small>
          </span>
          <strong>{formatNumber(summary?.[card.key] ?? 0)}</strong>
        </button>
      ))}
    </section>
  );
}
