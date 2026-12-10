import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STATUS_ORDER, statusLabel } from "../../utils/format";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";

const STATUS_OPTIONS = [["", "All statuses"], ...STATUS_ORDER.map((s) => [s, statusLabel(s)])];

export default function TraderFilters({ search, onSearch, status, onStatus, tm, onTm, tmOptions, onClear }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput placeholder="Search name or ID" value={search} onChange={(e) => onSearch(e.target.value)} aria-label="Search traders" />
      <SimpleSelect value={status} onChange={onStatus} options={STATUS_OPTIONS} aria-label="Filter by status" className="w-36" />
      <SimpleSelect value={tm} onChange={onTm} aria-label="Filter by TM ID" className="w-48"
        options={[["", "All TM IDs"], ...tmOptions.map(([id, name]) => [id, name ? `${id} · ${name}` : id])]} />
      {(search || status || tm) && <Button variant="ghost" size="sm" onClick={onClear}><X />Clear</Button>}
    </div>
  );
}
