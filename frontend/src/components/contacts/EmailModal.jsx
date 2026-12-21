import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Modal from "../common/Modal";

export default function EmailModal({ edit, onChange, onSave, onClose, who = "trader" }) {
  return (
    <Modal title={`Email for ${edit.contact.user_name || edit.contact.user_id}`} onClose={onClose}>
      <form className="grid gap-3" onSubmit={onSave}>
        <Label>
          Email address
          <Input type="email" autoFocus value={edit.email} placeholder={`${who}@example.com`}
            onChange={(e) => onChange({ ...edit, email: e.target.value })} />
        </Label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={edit.enabled} onCheckedChange={(checked) => onChange({ ...edit, enabled: checked === true })} />
          Send email alerts to this {who}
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
