import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="flex shrink-0 items-center justify-center gap-3 border-t py-2">
      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft />Previous</Button>
      <span className="text-sm text-muted-foreground">Page {page + 1} of {pages}</span>
      <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Next<ChevronRight /></Button>
    </div>
  );
}
