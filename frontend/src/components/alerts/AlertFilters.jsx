import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";

const EVENTS = [
  ["", "All events"], ["CAUTION", "Caution"], ["WARNING", "Warning"], ["CRITICAL", "Critical"], ["COOLING_OFF", "Cooling-off"],
  ["RISING", "Rising"], ["STILL_HIGH", "Reduced, still high"], ["DOWNGRADE", "Downgrade"], ["RECOVERY", "Recovery"],
];
const DELIVERIES = [["", "Any delivery"], ["sent", "Sent"], ["pending", "Pending"], ["failed", "Failed"], ["not_sent", "Not sent"]];

export default function AlertFilters({ filters, search, onSearch, onChange, onClear, events = EVENTS, searchLabel = "Search trader, TM, user" }) {
  const set = (key) => (event) => onChange(key, event.target.value);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput placeholder={searchLabel} value={search} onChange={(e) => onSearch(e.target.value)} aria-label="Search alerts" />
      <SimpleSelect value={filters.event_type} onChange={(v) => onChange("event_type", v)} options={events} aria-label="Event type" />
      <SimpleSelect value={filters.delivery} onChange={(v) => onChange("delivery", v)} options={DELIVERIES} aria-label="Delivery state" className="w-36" />
      <Input type="date" className="w-36" value={filters.date_from} onChange={set("date_from")} aria-label="From date" />
      <Input type="date" className="w-36" value={filters.date_to} onChange={set("date_to")} aria-label="To date" />
      <Button variant="ghost" size="sm" onClick={onClear}><X />Clear</Button>
    </div>
  );
}
