import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Modal from "../common/Modal";

export default function AddContactModal({ contact, onChange, onSave, onClose }) {
  const field = (key) => ({ value: contact[key], onChange: (e) => onChange({ ...contact, [key]: e.target.value }) });
  return (
    <Modal title="Add MCX trader contact" onClose={onClose}>
      <form className="grid gap-3" onSubmit={onSave}>
        <Label>TM ID<Input required {...field("tm_id")} /></Label>
        <Label>User ID<Input required {...field("user_id")} /></Label>
        <Label>Trader name<Input {...field("user_name")} /></Label>
        <Label>Email<Input type="email" {...field("email")} /></Label>
        {contact.error && <div className="text-sm text-critical">{contact.error}</div>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!contact.tm_id.trim() || !contact.user_id.trim()}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}
