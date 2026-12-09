import { bandRange, STATUS_ORDER, statusLabel, statusTone } from "../../utils/format";

export default function ThresholdBands({ thresholds }) {
  if (!thresholds) return "—";
  return (
    <span className="band-list">
      {STATUS_ORDER.map((s) => (
        <span key={s} className={`text-${statusTone(s)}`}>{statusLabel(s)} {bandRange(s, thresholds).replace("OTR ", "")}</span>
      ))}
    </span>
  );
}
