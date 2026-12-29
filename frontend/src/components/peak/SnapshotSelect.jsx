import SimpleSelect from "../common/SimpleSelect";
import { formatCompact } from "../../utils/peakFormat";

function label(s, latest) {
  const short = s.shortfall_clients ? `${s.shortfall_clients} short · ${formatCompact(s.shortfall)}` : "none short";
  return `#${s.number} · ${s.time?.slice(0, 5)} · ${short}${latest ? " · latest" : ""}`;
}

/** Picks which of the day's snapshot files the table and stats show. Choosing the newest sends "" so new files keep showing up. */
export default function SnapshotSelect({ snapshots, value, onChange }) {
  if (!snapshots.length) return null;
  const last = snapshots.length - 1;
  return (
    <SimpleSelect value={String(value ?? snapshots[last].number)}
      onChange={(v) => onChange(v === String(snapshots[last].number) ? "" : v)} aria-label="Snapshot file" className="w-64"
      options={snapshots.map((s, i) => [String(s.number), label(s, i === last)])} />
  );
}
