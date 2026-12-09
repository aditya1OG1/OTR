import Modal from "../common/Modal";

export default function EmailModal({ edit, onChange, onSave, onClose }) {
  return (
    <Modal title={`Email for ${edit.contact.user_name || edit.contact.user_id}`} onClose={onClose}>
      <form className="form-grid" onSubmit={onSave}>
        <label>
          Email address
          <input type="email" autoFocus value={edit.email} placeholder="trader@example.com"
            onChange={(e) => onChange({ ...edit, email: e.target.value })} />
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={edit.enabled} onChange={(e) => onChange({ ...edit, enabled: e.target.checked })} />
          Send email alerts to this trader
        </label>
        {edit.error && <div className="field-error">{edit.error}</div>}
        <div className="modal-actions">
          <button type="button" className="button ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary" disabled={edit.busy}>{edit.busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}
