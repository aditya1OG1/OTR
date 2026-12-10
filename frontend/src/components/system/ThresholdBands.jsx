import { TONE_TEXT } from "@/lib/tones";
import { bandRange, STATUS_ORDER, statusLabel, statusTone } from "../../utils/format";

export default function ThresholdBands({ thresholds }) {
  if (!thresholds) return "—";
  return (
    <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
      {STATUS_ORDER.map((s) => (
        <span key={s} className={TONE_TEXT[statusTone(s)]}>{statusLabel(s)} {bandRange(s, thresholds).replace("OTR ", "")}</span>
      ))}
    </span>
  );
}
