import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "../../api/endpoints";
import { formatCompact, formatDay } from "../../utils/peakFormat";
import Panel, { PanelScroll } from "../common/Panel";

const NAME_DATE = /_(\d{4})(\d{2})(\d{2})_/;

/** Trading day a file belongs to: the snapshot date, or the date in a penalty file's name. */
export function fileDay(file) {
  if (file.kind !== "penalty" && file.trade_date) return file.trade_date;
  const m = NAME_DATE.exec(file.file_name || "");
  return m ? `${m[1]}-${m[2]}-${m[3]}` : (file.processed_at || "").slice(0, 10);
}

const order = (f) => [f.kind === "penalty" ? 1 : 0, f.snapshot_no ?? 0, f.snapshot_time || ""];
const compare = (a, b) => {
  const [x, y] = [order(a), order(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]);
};

export function groupByDay(files) {
  const days = {};
  for (const f of files) (days[fileDay(f)] ||= []).push(f);
  return Object.entries(days).sort(([a], [b]) => b.localeCompare(a)).map(([day, list]) => [day, list.sort(compare)]);
}

function FileItem({ file, selected, onSelect }) {
  const penalty = file.kind === "penalty";
  const rejected = file.status === "rejected";
  return (
    <div data-row="peak-report" aria-selected={selected}
      className={cn("flex items-center gap-2 border-b px-3 py-2 last:border-b-0", selected ? "bg-primary/15" : "hover:bg-white/5")}>
      <button type="button" onClick={() => onSelect(file)} className="min-w-0 flex-1 cursor-pointer text-left">
        <div className="flex items-baseline gap-2">
          <span className={cn("text-sm font-semibold", selected ? "text-white" : "text-foreground")}>
            {penalty ? "MCX penalty file" : `${file.snapshot_time?.slice(0, 5) || "—"} · Snapshot ${file.snapshot_no ?? "?"}`}
          </span>
        </div>
        <div className={cn("truncate text-xs", rejected ? "text-critical" : "text-muted-foreground")}>
          {rejected ? "Rejected — cannot be read"
            : penalty ? `${file.row_count} rows`
              : `${file.row_count} clients · ${file.shortfall_clients ? `${file.shortfall_clients} short, ${formatCompact(file.total_shortfall)}` : "no shortfall"}`}
        </div>
      </button>
      {file.available ? (
        <a href={api.peakFileUrl(file.id)} aria-label={`Download ${file.file_name}`} title="Download file"
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-white/10 hover:text-foreground">
          <Download className="size-4" />
        </a>
      ) : <span className="text-[10px] text-muted-foreground" title="Removed after the retention period">deleted</span>}
    </div>
  );
}

export default function PeakFileList({ files, selectedId, onSelect }) {
  const groups = groupByDay(files);
  return (
    <Panel fill title="Files" subtitle={`${files.length} received`} className="md:w-60 md:flex-none">
      <PanelScroll>
        {groups.map(([day, list]) => (
          <section key={day} aria-label={formatDay(day)}>
            <h3 className="sticky top-0 z-10 border-b bg-secondary px-3 py-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              {formatDay(day)}
            </h3>
            {list.map((f) => <FileItem key={f.id} file={f} selected={f.id === selectedId} onSelect={onSelect} />)}
          </section>
        ))}
        {!files.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">No peak margin files yet.</p>}
      </PanelScroll>
    </Panel>
  );
}
