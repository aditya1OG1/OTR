import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export default function SortHeader({ label, field, sort, onSort, className }) {
  const active = sort.field === field;
  const next = active && sort.order === "desc" ? "asc" : "desc";
  const Icon = !active ? ChevronsUpDown : sort.order === "asc" ? ChevronUp : ChevronDown;
  return (
    <TableHead className={className} aria-sort={active ? (sort.order === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort({ field, order: next })}
        className={cn("inline-flex cursor-pointer items-center gap-1 uppercase hover:text-foreground", active && "text-foreground")}>
        {label}
        <Icon className={cn("size-3", !active && "opacity-50")} />
      </button>
    </TableHead>
  );
}
