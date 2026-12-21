import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "../../api/endpoints";
import Modal from "../common/Modal";
import Notice from "../common/Notice";

const MIN_LENGTH = 10;

function problem(form) {
  if (!form.current || !form.next) return null;
  if (form.next.length < MIN_LENGTH) return `At least ${MIN_LENGTH} characters.`;
  if (!/[a-z]/i.test(form.next) || !/[^a-z]/i.test(form.next)) return "Use letters and at least one number or symbol.";
  if (form.next === form.current) return "Must be different from the current password.";
  if (form.confirm && form.confirm !== form.next) return "The two new passwords do not match.";
  return null;
}

export default function ChangePasswordModal({ onClose }) {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [state, setState] = useState({ busy: false, error: "", done: false });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const hint = problem(form);
  const ready = form.current && form.next && form.confirm === form.next && !hint;

  const submit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    setState({ busy: true, error: "", done: false });
    try {
      await api.changePassword(form.current, form.next);
      setState({ busy: false, error: "", done: true });
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setState({ busy: false, error: err.message, done: false });
    }
  };

  if (state.done) {
    return (
      <Modal title="Password changed" onClose={onClose} actions={<Button onClick={onClose}>Done</Button>}>
        <Notice tone="info">
          The new password is active. You stay signed in here; every other browser has been signed out and needs the new password.
        </Notice>
      </Modal>
    );
  }

  return (
    <Modal title="Change password" onClose={onClose}>
      <form className="grid gap-3" onSubmit={submit} noValidate>
        <Label>
          Current password
          <Input type="password" autoFocus autoComplete="current-password" value={form.current} onChange={set("current")} />
        </Label>
        <Label>
          New password
          <Input type="password" autoComplete="new-password" value={form.next} onChange={set("next")} />
        </Label>
        <Label>
          Confirm new password
          <Input type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
        </Label>
        <p className="m-0 text-xs text-muted-foreground">
          At least {MIN_LENGTH} characters, with letters and a number or symbol. Changing it signs out every other browser.
        </p>
        {hint && <div className="text-sm text-warning">{hint}</div>}
        <Notice tone="critical">{state.error}</Notice>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!ready || state.busy}>{state.busy ? "Saving…" : "Change password"}</Button>
        </div>
      </form>
    </Modal>
  );
}
