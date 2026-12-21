import { useMemo, useState } from "react";
import { Pencil, Send, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { clientName, formatAmount, formatDay } from "../../utils/peakFormat";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";
import { TelegramState } from "../contacts/ContactRow";

const FILTERS = [
  ["", "All clients"],
  ["short", "Short now"],
  ["no_email", "Missing email"],
  ["no_telegram", "Telegram not linked"],
];

function matches(c, needle, filter) {
  if (needle && ![c.client, c.name, c.email, c.tm_id].some((v) => String(v ?? "").toLowerCase().includes(needle))) return false;
  if (filter === "short") return c.in_latest_day && c.shortfall > 0;
  if (filter === "no_email") return !c.email;
  if (filter === "no_telegram") return !c.telegram_linked;
  return true;
}

export default function PeakContactsTable({ contacts, onEdit, onLinkCode, onUnlink }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return contacts.filter((c) => matches(c, needle, filter));
  }, [contacts, search, filter]);

  return (
    <Panel title={`${rows.length} client${rows.length === 1 ? "" : "s"}`}
      actions={
        <>
          <SearchInput placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search clients" />
          <SimpleSelect value={filter} onChange={setFilter} options={FILTERS} aria-label="Client filter" className="w-44" />
        </>
      }>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead><TableHead>TM ID</TableHead><TableHead className="text-right">Shortfall now</TableHead>
              <TableHead>Email</TableHead><TableHead>Telegram</TableHead><TableHead aria-label="Actions" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.key} data-row="peak-contact">
                <TableCell>
                  <div className="font-mono text-xs font-semibold text-foreground">{c.client}</div>
                  <div className="text-xs text-muted-foreground">{clientName(c) || "No name"}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">{c.tm_id}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {!c.in_latest_day ? <span className="text-xs text-muted-foreground">{c.last_seen_day ? `Last seen ${formatDay(c.last_seen_day)}` : "Not in files yet"}</span>
                    : c.shortfall > 0 ? <span className="font-semibold text-critical">{formatAmount(c.shortfall)}</span>
                      : <span className="text-normal">None</span>}
                </TableCell>
                <TableCell className="min-w-56 whitespace-normal">
                  {c.email ? (
                    <span className={cn(!c.email_enabled && "text-muted-foreground line-through")}
                      title={c.email_enabled ? c.email : "Email alerts paused"}>{c.email}</span>
                  ) : <span className="text-muted-foreground">No email</span>}
                </TableCell>
                <TableCell><TelegramState contact={c} /></TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => onEdit(c)}><Pencil />Edit</Button>
                    {c.telegram_linked ? (
                      <Button variant="destructive" size="sm" onClick={() => onUnlink(c)}><Unlink />Unlink</Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => onLinkCode(c)}>
                        <Send />{c.link_code_expires_at ? "New code" : "Telegram code"}
                      </Button>
                    )}
                  </span>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableEmpty colSpan={6}>No clients yet. Clients appear here after the first peak margin file is processed.</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
