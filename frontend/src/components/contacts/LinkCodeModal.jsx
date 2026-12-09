import { formatDateTime } from "../../utils/format";
import Modal from "../common/Modal";

export default function LinkCodeModal({ linkCode, onCopy, onClose }) {
  const { contact } = linkCode;
  return (
    <Modal title="One-time Telegram link code" onClose={onClose}
      actions={<button type="button" className="button primary" onClick={onClose}>Done</button>}>
      <p>
        For <strong>{contact.user_name || contact.user_id}</strong> ({contact.exchange} · TM {contact.tm_id} / User {contact.user_id}).
        Share it privately with the verified trader only.
      </p>
      <div className="code-box">
        <code>/link {linkCode.code}</code>
        <button type="button" className="button small" onClick={() => onCopy(`/link ${linkCode.code}`)}>
          {linkCode.copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="muted small">
        The trader opens the bot, sends /start, then sends the line above. Expires {formatDateTime(linkCode.expires_at)}.
        The code is shown only once; generating a new code replaces it.
      </p>
    </Modal>
  );
}
