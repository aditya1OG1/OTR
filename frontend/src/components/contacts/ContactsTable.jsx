import { useMemo, useState } from "react";
import Panel from "../common/Panel";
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

export default function ContactsTable({ contacts, showExchange, onEditEmail, onLinkCode, onUnlink }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return contacts.filter((c) => matches(c, needle, filter));
  }, [contacts, search, filter]);

  return (
    <Panel>
      <div className="toolbar">
        <span className="toolbar-title">{rows.length} trader{rows.length === 1 ? "" : "s"}</span>
        <span className="spacer" />
        <div className="filters">
          <input type="search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search contacts" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Contact filter">
            {FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Trader</th><th>ID</th><th>Status</th><th className="num">OTR</th><th>Email</th><th>Telegram</th>
              <th className="actions" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <ContactRow key={c.key} contact={c} showExchange={showExchange} onEditEmail={onEditEmail}
                onLinkCode={onLinkCode} onUnlink={onUnlink} />
            ))}
            {!rows.length && (
              <tr><td colSpan={7} className="empty-state">No traders yet. Traders appear here after the first report is processed.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
