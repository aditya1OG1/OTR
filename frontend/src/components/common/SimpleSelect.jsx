import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ANY = "__any__";

/** shadcn Select over [value, label] pairs; "" is allowed as the "any" option (Radix does not accept empty values). */
export default function SimpleSelect({ value, onChange, options, className, ...props }) {
  return (
    <Select value={value === "" ? ANY : value} onValueChange={(v) => onChange(v === ANY ? "" : v)}>
      <SelectTrigger className={cn("w-40", className)} aria-label={props["aria-label"]}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, label]) => <SelectItem key={v || ANY} value={v === "" ? ANY : v}>{label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
