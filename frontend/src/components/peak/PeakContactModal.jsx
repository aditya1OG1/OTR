import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Modal from "../common/Modal";

/** Edit a peak margin client's name and email. `edit.isNew` also asks for the TM ID and client code. */
export default function PeakContactModal({ edit, onChange, onSave, onClose }) {
  const set = (key) => (e) => onChange({ ...edit, [key]: e.target.value });
  return (
    <Modal title={edit.isNew ? "Add client contact" : `Client ${edit.client}`} onClose={onClose}>
      <form className="grid gap-3" onSubmit={onSave}>
        {edit.isNew && (
          <div className="grid grid-cols-2 gap-3">
            <Label>TM ID<Input required value={edit.tm_id} onChange={set("tm_id")} /></Label>
            <Label>Client code<Input required autoFocus value={edit.client} onChange={set("client")} /></Label>
          </div>
        )}
        <Label>Client name<Input autoFocus={!edit.isNew} value={edit.user_name} placeholder="Optional" onChange={set("user_name")} /></Label>
        <Label>Email address<Input type="email" value={edit.email} placeholder="client@example.com" onChange={set("email")} /></Label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={edit.enabled} onCheckedChange={(checked) => onChange({ ...edit, enabled: checked === true })} />
          Send peak margin email alerts to this client
        </label>
        {edit.error && <div className="text-sm text-critical">{edit.error}</div>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={edit.busy}>{edit.busy ? "Saving…" : "Save"}</Button>
        </div>
      </form>
    </Modal>
  );
}
