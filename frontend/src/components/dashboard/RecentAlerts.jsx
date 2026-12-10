import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { bandRange, formatNumber, formatShortDateTime } from "../../utils/format";
import { EventBadge, OtrValue } from "../common/Badges";
import Panel, { PanelScroll } from "../common/Panel";

export default function RecentAlerts({ alerts, thresholds }) {
  return (
    <Panel title="Recent alerts" className="flex flex-col xl:h-[236px]"
      actions={<Button asChild variant="ghost" size="sm"><a href="#/alerts">View all</a></Button>}>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead><TableHead>Name</TableHead><TableHead>Alert</TableHead><TableHead>ID</TableHead>
              <TableHead className="text-right">OTR</TableHead><TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Trades</TableHead><TableHead>Range</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(alerts || []).map((a) => (
              <TableRow key={a.id} title={a.message}>
                <TableCell className="text-muted-foreground">{formatShortDateTime(a.created_at)}</TableCell>
                <TableCell className="font-semibold">{a.user_name || a.user_id}</TableCell>
                <TableCell><EventBadge eventType={a.event_type} /></TableCell>
                <TableCell className="font-mono text-xs">{a.tm_id}/{a.user_id}</TableCell>
                <TableCell className="text-right"><OtrValue value={a.otr} status={a.status} /></TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(a.total_requests)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(a.total_trades)}</TableCell>
                <TableCell>{bandRange(a.status, thresholds) || a.status}</TableCell>
              </TableRow>
            ))}
            {!alerts?.length && <TableEmpty colSpan={8}>No status changes recorded yet.</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
