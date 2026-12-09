import { EXCHANGE_TABS, exchangeInfo } from "../../constants/exchanges";
import Modal from "../common/Modal";

const CHOICES = EXCHANGE_TABS.filter((tab) => tab.code !== "ALL");

export default function AddContactModal({ contact, onChange, onSave, onClose, fixedExchange }) {
  const info = exchangeInfo(contact.exchange);
  const field = (key) => ({ value: contact[key], onChange: (e) => onChange({ ...contact, [key]: e.target.value }) });
  return (
    <Modal title="Add trader contact" onClose={onClose}>
      <form className="form-grid" onSubmit={onSave}>
        <label>
          Exchange
          <select disabled={Boolean(fixedExchange)} {...field("exchange")}>
            {CHOICES.map((tab) => <option key={tab.code} value={tab.code}>{tab.label}</option>)}
          </select>
        </label>
        <label>{info.memberLabel}<input required {...field("tm_id")} /></label>
        <label>{info.userLabel}<input required {...field("user_id")} /></label>
        <label>Trader name<input {...field("user_name")} /></label>
        <label>Email<input type="email" {...field("email")} /></label>
        {contact.error && <div className="field-error">{contact.error}</div>}
        <div className="modal-actions">
          <button type="button" className="button ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary" disabled={!contact.tm_id.trim() || !contact.user_id.trim()}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
