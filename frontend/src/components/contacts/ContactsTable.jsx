import { useMemo, useState } from "react";
import { Table, TableBody, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import SimpleSelect from "../common/SimpleSelect";
import ContactRow from "./ContactRow";

const FILTERS = [
  ["", "All traders"],
  ["in_report", "In latest report"],
  ["no_email", "Missing email"],
  ["no_telegram", "Telegram not linked"],
];

function matches(contact, needle, filter) {
  const fields = [contact.user_name, contact.tm_name, contact.tm_id, contact.user_id, contact.email];
  if (needle && !fields.some((v) => String(v ?? "").toLowerCase().includes(needle))) return false;
  if (filter === "no_email") return !contact.email;
  if (filter === "no_telegram") return !contact.telegram_linked;
  if (filter === "in_report") return contact.in_latest_report;
  return true;
}

export default function ContactsTable({ contacts, onEditEmail, onLinkCode, onUnlink }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return contacts.filter((c) => matches(c, needle, filter));
  }, [contacts, search, filter]);

  return (
    <Panel title={`${rows.length} trader${rows.length === 1 ? "" : "s"}`}
      actions={
        <>
          <SearchInput placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search contacts" />
          <SimpleSelect value={filter} onChange={setFilter} options={FILTERS} aria-label="Contact filter" className="w-44" />
        </>
      }>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Trader</TableHead><TableHead>ID</TableHead><TableHead>Status</TableHead>
              <TableHead className="text-right">OTR</TableHead><TableHead>Email</TableHead><TableHead>Telegram</TableHead>
              <TableHead aria-label="Actions" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => <ContactRow key={c.key} contact={c} onEditEmail={onEditEmail} onLinkCode={onLinkCode} onUnlink={onUnlink} />)}
            {!rows.length && <TableEmpty colSpan={7}>No traders yet. Traders appear here after the first report is processed.</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
    </Panel>
  );
}
