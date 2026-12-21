import { Mail, Send, Unlink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { STATUS_ROW } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatShortDateTime } from "../../utils/format";
import { OtrValue, StatusBadge } from "../common/Badges";

const chip = "text-[11px] font-medium tracking-normal normal-case";

export function TelegramState({ contact }) {
  if (contact.telegram_linked) {
    return (
      <Badge tone="normal" className={chip} title={`Linked ${formatShortDateTime(contact.telegram_linked_at)}`}>
        <span className="size-1.5 rounded-full bg-current" />Linked{contact.telegram_username ? ` @${contact.telegram_username}` : ""}
      </Badge>
    );
  }
  if (contact.link_code_expires_at) {
    return (
      <Badge tone="info" className={chip} title={`Code valid until ${formatShortDateTime(contact.link_code_expires_at)}`}>
        <span className="size-1.5 rounded-full bg-current" />Code sent
      </Badge>
    );
  }
  return <Badge className={chip}><span className="size-1.5 rounded-full bg-current" />Not linked</Badge>;
}

export default function ContactRow({ contact, onEditEmail, onLinkCode, onUnlink }) {
  const inReport = contact.in_latest_report && contact.status;
  return (
    <TableRow data-row="contact" className={cn(inReport && STATUS_ROW[contact.status])}>
      <TableCell>
        <div className="font-semibold">{contact.user_name || "—"}</div>
        <div className="text-xs text-muted-foreground">{contact.tm_name || "—"}</div>
      </TableCell>
      <TableCell className="font-mono text-xs">{contact.tm_id}/{contact.user_id}</TableCell>
      <TableCell>
        {inReport ? <StatusBadge status={contact.status} /> : <span className="text-xs text-muted-foreground">Not in latest report</span>}
      </TableCell>
      <TableCell className="text-right">
        {contact.otr != null ? <OtrValue value={contact.otr} status={contact.status} /> : <span className="text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="min-w-56 whitespace-normal">
        {contact.email ? (
          <span className={cn(!contact.email_enabled && "text-muted-foreground line-through")}
            title={contact.email_enabled ? contact.email : "Email alerts paused"}>{contact.email}</span>
        ) : <span className="text-muted-foreground">No email</span>}
      </TableCell>
      <TableCell><TelegramState contact={contact} /></TableCell>
      <TableCell className="text-right">
        <span className="inline-flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => onEditEmail(contact)}><Mail />{contact.email ? "Edit email" : "Add email"}</Button>
          {contact.telegram_linked ? (
            <Button variant="destructive" size="sm" onClick={() => onUnlink(contact)}><Unlink />Unlink</Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => onLinkCode(contact)}>
              <Send />{contact.link_code_expires_at ? "New code" : "Telegram code"}
            </Button>
          )}
        </span>
      </TableCell>
    </TableRow>
  );
}
