import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import LinkCodeModal from "../components/contacts/LinkCodeModal";
import PageHeader from "../components/layout/PageHeader";
import PeakContactModal from "../components/peak/PeakContactModal";
import PeakContactsTable from "../components/peak/PeakContactsTable";
import { useApiData } from "../hooks/useApiData";
import { clientName } from "../utils/peakFormat";

const label = (c) => clientName(c) || c.client;

export default function PeakContactsPage() {
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.peakContacts());
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const [edit, setEdit] = useState(null);
  const [linkCode, setLinkCode] = useState(null);
  const fail = (err) => setMessage({ tone: "critical", text: err.message });

  const openEdit = (c) => setEdit({
    tm_id: c.tm_id, client: c.client, user_name: c.user_name || "", email: c.email || "",
    enabled: c.email ? c.email_enabled : true, error: "", busy: false,
  });
  const openNew = () => {
    const tm = data?.items?.[0]?.tm_id || "";
    setEdit({ isNew: true, tm_id: tm, client: "", user_name: "", email: "", enabled: true, error: "", busy: false });
  };

  const save = async (event) => {
    event.preventDefault();
    setEdit({ ...edit, busy: true, error: "" });
    try {
      await api.updatePeakContact(edit.tm_id.trim(), edit.client.trim(), {
        email: edit.email.trim() || null, email_enabled: edit.enabled, user_name: edit.user_name.trim() || null,
      });
      setMessage({ tone: "info", text: `Saved client ${edit.client.trim()}.` });
      setEdit(null);
      refresh();
    } catch (err) {
      setEdit((current) => current && { ...current, busy: false, error: err.message });
    }
  };

  const generateCode = async (c) => {
    try {
      const result = await api.createPeakLinkCode(c.tm_id, c.client);
      setLinkCode({ ...result, contact: { ...c, user_name: label(c) } });
      refresh();
    } catch (err) {
      fail(err);
    }
  };

  const unlink = async (c) => {
    if (!window.confirm(`Unlink Telegram for ${label(c)}? They will stop receiving peak margin alerts on Telegram.`)) return;
    try {
      await api.unlinkPeakTelegram(c.tm_id, c.client);
      setMessage({ tone: "info", text: "Telegram link removed." });
      refresh();
    } catch (err) {
      fail(err);
    }
  };

  const copy = async (text) => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copied = false;
    }
    setLinkCode((current) => current && { ...current, copied });
  };

  return (
    <>
      <PageHeader title="Peak margin clients" lastLoadedAt={lastLoadedAt} onRefresh={refresh}
        subtitle="Clients get their own peak margin alerts by email or Telegram; RMS gets every alert.">
        <Button onClick={openNew}><Plus />Add client</Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      <PeakContactsTable contacts={data?.items ?? []} onEdit={openEdit} onLinkCode={generateCode} onUnlink={unlink} />
      {edit && <PeakContactModal edit={edit} onChange={setEdit} onSave={save} onClose={() => setEdit(null)} />}
      {linkCode && <LinkCodeModal who="client" linkCode={linkCode} onCopy={copy} onClose={() => setLinkCode(null)} />}
    </>
  );
}
