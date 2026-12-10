import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import AddContactModal from "../components/contacts/AddContactModal";
import ContactsTable from "../components/contacts/ContactsTable";
import EmailModal from "../components/contacts/EmailModal";
import LinkCodeModal from "../components/contacts/LinkCodeModal";
import PageHeader from "../components/layout/PageHeader";
import { useApiData } from "../hooks/useApiData";

const nameOf = (contact) => contact.user_name || contact.user_id;
const EMPTY_CONTACT = { tm_id: "", user_id: "", user_name: "", email: "" };

export default function ContactsPage() {
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.contacts());
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const [linkCode, setLinkCode] = useState(null);
  const [newContact, setNewContact] = useState(null);
  const [emailEdit, setEmailEdit] = useState(null);

  const fail = (err) => setMessage({ tone: "critical", text: err.message });

  const openEmail = (contact) =>
    setEmailEdit({ contact, email: contact.email || "", enabled: contact.email ? contact.email_enabled : true, error: "", busy: false });

  const saveEmail = async (event) => {
    event.preventDefault();
    const { contact, email, enabled } = emailEdit;
    setEmailEdit({ ...emailEdit, busy: true, error: "" });
    try {
      await api.updateContact(contact.tm_id, contact.user_id, {
        email: email.trim() || null, email_enabled: enabled, user_name: contact.user_name, tm_name: contact.tm_name,
      });
      setEmailEdit(null);
      setMessage({ tone: "info", text: `Saved email for ${nameOf(contact)}.` });
      refresh();
    } catch (err) {
      setEmailEdit((current) => current && { ...current, busy: false, error: err.message });
    }
  };

  const generateCode = async (contact) => {
    try {
      setLinkCode({ ...(await api.createLinkCode(contact.tm_id, contact.user_id)), contact });
      refresh();
    } catch (err) {
      fail(err);
    }
  };

  const unlink = async (contact) => {
    if (!window.confirm(`Unlink Telegram for ${nameOf(contact)}? They will stop receiving Telegram alerts.`)) return;
    try {
      await api.unlinkTelegram(contact.tm_id, contact.user_id);
      setMessage({ tone: "info", text: "Telegram link removed." });
      refresh();
    } catch (err) {
      fail(err);
    }
  };

  const addContact = async (event) => {
    event.preventDefault();
    try {
      await api.updateContact(newContact.tm_id.trim(), newContact.user_id.trim(), {
        email: newContact.email.trim() || null, email_enabled: true, user_name: newContact.user_name.trim() || null,
      });
      setNewContact(null);
      setMessage({ tone: "info", text: "Contact added." });
      refresh();
    } catch (err) {
      setNewContact({ ...newContact, error: err.message });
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
      <PageHeader title="Traders & Contacts" lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        <Button onClick={() => setNewContact(EMPTY_CONTACT)}><Plus />Add contact</Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      <ContactsTable contacts={data?.items ?? []} onEditEmail={openEmail} onLinkCode={generateCode} onUnlink={unlink} />
      {linkCode && <LinkCodeModal linkCode={linkCode} onCopy={copy} onClose={() => setLinkCode(null)} />}
      {emailEdit && <EmailModal edit={emailEdit} onChange={setEmailEdit} onSave={saveEmail} onClose={() => setEmailEdit(null)} />}
      {newContact && <AddContactModal contact={newContact} onChange={setNewContact} onSave={addContact} onClose={() => setNewContact(null)} />}
    </>
  );
}
