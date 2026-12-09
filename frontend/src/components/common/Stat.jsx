export default function Stat({ label, value, sub, dot, tone }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${tone ? `text-${tone}` : ""}`}>
        {dot && <span className={`dot-indicator ${dot}`} />}
        <span className="ellipsis">{value}</span>
      </span>
      {sub && <span className="stat-sub" title={typeof sub === "string" ? sub : undefined}>{sub}</span>}
    </div>
  );
}
