import { formatRelative } from "../../utils/format";

const STEPS = [
  ["checking file is complete", "Checking"],
  ["downloading", "Downloading"],
  ["processing", "Processing"],
];

export default function ActivityBar({ current }) {
  if (!current) return null;
  const index = STEPS.findIndex(([stage]) => stage === current.stage);
  return (
    <div className="activity-bar" role="status">
      <span className="dot-indicator normal pulse" />
      <span>Fetching <span className="mono">{current.name}</span></span>
      <span className="muted small">started {formatRelative(current.since)}</span>
      <span className="progress-steps">
        {STEPS.map(([stage, label], i) => (
          <span key={stage} className={i < index ? "done" : i === index ? "active" : ""}>{label}</span>
        ))}
      </span>
    </div>
  );
}
