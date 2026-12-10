import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatNumber, formatRupees } from "../../utils/format";
import { slabRange } from "../../utils/penaltyFormat";

const NUM = "text-right tabular-nums";

export default function SlabTable({ estimate: e }) {
  return (
    <div className="mt-1 overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Slab</TableHead><TableHead className="text-right">Order range</TableHead>
            <TableHead className="text-right">Orders in slab</TableHead><TableHead className="text-right">Rate</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {e.slabs.map((s) => (
            <TableRow key={s.from_otr} className={cn(!s.orders && "text-muted-foreground/60")}>
              <TableCell>{slabRange(s)}</TableCell>
              <TableCell className={cn(NUM, "font-mono text-xs")}>{formatNumber(s.orders_from)} – {s.orders_to == null ? "∞" : formatNumber(s.orders_to)}</TableCell>
              <TableCell className={NUM}>{formatNumber(s.orders)}</TableCell>
              <TableCell className={NUM}>₹{s.rate.toFixed(2)}</TableCell>
              <TableCell className={NUM}>{formatRupees(s.amount)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="border-t font-semibold">
            <TableCell colSpan={4}>Estimated charge (incremental slabs)</TableCell>
            <TableCell className={NUM}>{formatRupees(e.slab_total)}</TableCell>
          </TableRow>
          <TableRow className="text-muted-foreground">
            <TableCell colSpan={4} className="whitespace-normal">
              Maximum, if every order were charged at the band rate: <span className="font-mono text-xs">{formatNumber(e.orders_for_otr)} × ₹{e.rate.toFixed(2)}</span>
            </TableCell>
            <TableCell className={NUM}>{formatRupees(e.band_total)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
