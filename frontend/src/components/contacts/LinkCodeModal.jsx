import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "../../utils/format";
import Modal from "../common/Modal";

export default function LinkCodeModal({ linkCode, onCopy, onClose, who = "trader" }) {
  const idLabel = who === "client" ? "Client" : "User";
  const { contact } = linkCode;
  return (
    <Modal title="One-time Telegram link code" onClose={onClose} actions={<Button onClick={onClose}>Done</Button>}>
      <p className="text-sm">
        For <strong>{contact.user_name || contact.user_id}</strong> (TM {contact.tm_id} / {idLabel} {contact.user_id}).
        Share it privately with the verified {who} only.
      </p>
      <div className="my-3 flex items-center justify-between gap-3 rounded-lg border bg-secondary px-3 py-2.5">
        <code className="text-lg font-bold tracking-wide text-white">/link {linkCode.code}</code>
        <Button variant="outline" size="sm" onClick={() => onCopy(`/link ${linkCode.code}`)}>
          {linkCode.copied ? <><Check />Copied</> : <><Copy />Copy</>}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        The {who} opens the bot, sends /start, then sends the line above. Expires {formatDateTime(linkCode.expires_at)}.
        The code is shown only once; generating a new code replaces it.
      </p>
    </Modal>
  );
}
