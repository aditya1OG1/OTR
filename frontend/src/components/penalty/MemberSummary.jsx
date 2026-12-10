import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatNumber, formatOtr } from "../../utils/format";
import { memberCharge } from "../../utils/penaltyFormat";
import Panel, { PanelScroll } from "../common/Panel";

const NUM = "text-right tabular-nums";

export default function MemberSummary({ members }) {
  if (!members.length) return null;
  return (
    <Panel title="Member-level estimate" subtitle="MCX levies the charge on the trading member for the whole day" className="shrink-0">
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>TM</TableHead><TableHead>Trading day</TableHead>
              <TableHead className="text-right">Total orders</TableHead><TableHead className="text-right">Orders for OTR</TableHead>
              <TableHead className="text-right">Trades</TableHead><TableHead className="text-right">Member OTR</TableHead>
              <TableHead>Band</TableHead><TableHead>Min. orders</TableHead><TableHead className="text-right">Est. charge</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => {
              const e = m.estimate;
              return (
                <TableRow data-row="member" key={`${m.tm_id}-${m.trading_day}`}>
                  <TableCell><span className="font-mono text-xs">{m.tm_id}</span>{m.tm_name && <div className="text-xs text-muted-foreground">{m.tm_name}</div>}</TableCell>
                  <TableCell>{m.trading_day || "—"}</TableCell>
                  <TableCell className={NUM}>{formatNumber(e.total_orders)}</TableCell>
                  <TableCell className={NUM}>{formatNumber(e.orders_for_otr)}</TableCell>
                  <TableCell className={NUM}>{formatNumber(e.trades)}</TableCell>
                  <TableCell className={cn(NUM, "font-bold")}>{formatOtr(e.otr)}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5">{e.band}{e.cooling_off && <Badge tone="cooloff">Cooling-off risk</Badge>}</span>
                  </TableCell>
                  <TableCell>{e.eligible ? <span className="text-critical">Met</span> : <span className="text-normal">Not met</span>}</TableCell>
                  <TableCell className={cn(NUM, "font-bold", e.chargeable && "text-critical")}>{memberCharge(e)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
