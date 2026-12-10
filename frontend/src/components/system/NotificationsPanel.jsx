import { Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Panel, { PanelScroll } from "../common/Panel";

const CHANNEL_LABEL = { email: "Email", telegram: "Telegram" };
const AUDIENCE_LABEL = { trader: "Traders", rms: "RMS" };

export default function NotificationsPanel({ channels, deliveries, busy, onTest }) {
  return (
    <Panel title="Notifications"
      actions={<span className="flex flex-wrap gap-1.5">{Object.entries(deliveries ?? {}).map(([status, count]) => (
        <Badge key={status} className="font-medium tracking-normal normal-case">{status} {count}</Badge>))}</span>}>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Channel</TableHead><TableHead>Audience</TableHead><TableHead>State</TableHead><TableHead aria-label="Test" /></TableRow>
          </TableHeader>
          <TableBody>
            {Object.entries(channels).flatMap(([channel, audiences]) =>
              Object.entries(audiences).map(([audience, info]) => (
                <TableRow key={`${channel}-${audience}`}>
                  <TableCell>{CHANNEL_LABEL[channel]}</TableCell>
                  <TableCell>{AUDIENCE_LABEL[audience]}</TableCell>
                  <TableCell>{info.enabled ? <Badge tone="normal">On</Badge> : <Badge title={info.reason}>Off</Badge>}</TableCell>
                  <TableCell className="text-right">
                    {audience === "rms" && (
                      <Button variant="outline" size="sm" disabled={busy === channel || !info.enabled} onClick={() => onTest(channel)}>
                        <Send />Send test
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
