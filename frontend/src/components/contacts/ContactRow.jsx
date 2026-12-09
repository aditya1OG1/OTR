import { StatusBadge } from "../common/Badges";
import ExchangeBadge from "../common/ExchangeBadge";
import { formatOtr, formatShortDateTime } from "../../utils/format";

export default function ContactRow({ contact, showExchange, onEditEmail, onLinkCode, onUnlink }) {
  const rowTone = contact.in_latest_report && contact.status ? `row-${contact.status.toLowerCase()}` : "";
  return (
    <tr className={rowTone}>
      <td>
        <div className="cell-title">{contact.user_name || "—"}</div>
        <div className="cell-sub">{contact.tm_name || "—"}</div>
      </td>
      <td className="mono">{showExchange && <ExchangeBadge item={contact} />} {contact.tm_id}/{contact.user_id}</td>
      <td>
        {contact.in_latest_report && contact.status
          ? <StatusBadge status={contact.status} />
          : <span className="faint small">Not in latest report</span>}
      </td>
      <td className="num">
        {contact.otr != null ? <span className={`otr-value ${contact.status}`}>{formatOtr(contact.otr)}</span> : <span className="faint">—</span>}
      </td>
      <td>
        {contact.email ? (
          <span className={contact.email_enabled ? "" : "faint strike"} title={contact.email_enabled ? contact.email : "Email alerts paused"}>
            {contact.email}
          </span>
        ) : (
          <span className="faint">No email</span>
        )}
      </td>
      <td>
        {contact.telegram_linked ? (
          <span className="chip normal" title={`Linked ${formatShortDateTime(contact.telegram_linked_at)}`}>
            <span className="dot" />Linked{contact.telegram_username ? ` @${contact.telegram_username}` : ""}
          </span>
        ) : contact.link_code_expires_at ? (
          <span className="chip info" title={`Code valid until ${formatShortDateTime(contact.link_code_expires_at)}`}>
            <span className="dot" />Code sent
          </span>
        ) : (
          <span className="chip"><span className="dot" />Not linked</span>
        )}
      </td>
      <td className="actions">
        <span className="row-actions">
          <button type="button" className="button small" onClick={() => onEditEmail(contact)}>
            {contact.email ? "Edit email" : "Add email"}
          </button>
          {contact.telegram_linked ? (
            <button type="button" className="button small danger" onClick={() => onUnlink(contact)}>Unlink</button>
          ) : (
            <button type="button" className="button small" onClick={() => onLinkCode(contact)}>
              {contact.link_code_expires_at ? "New code" : "Telegram code"}
            </button>
          )}
        </span>
      </td>
    </tr>
  );
}
