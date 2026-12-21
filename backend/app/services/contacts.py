import re

from ..core.timeutil import iso_now, parse_iso, utc_now
from ..domain.exchanges import matches_exchange
from ..domain.otr import split_key, trader_key
from ..domain.peak_alerts import is_peak_key
from ..storage.stores import get_stores

EMAIL_PATTERN = re.compile(r"^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$")


class ContactError(ValueError):
    pass


def list_contacts(stores=None, exchange=None):
    stores = stores or get_stores()
    state = stores.trader_state.read()
    contacts = stores.contacts.read()["contacts"]
    telegram = stores.telegram.read()
    current = {t["key"]: t for t in state.get("traders", [])}
    last_known = state.get("last_known") or {}
    now = utc_now()
    pending_codes = {}
    for record in telegram.get("codes", {}).values():
        expires = parse_iso(record.get("expires_at"))
        if expires and expires > now:
            pending_codes[record["key"]] = record["expires_at"]

    keys = list(dict.fromkeys(list(current) + list(last_known) + list(contacts)))
    rows = []
    for key in keys:
        if is_peak_key(key):
            continue
        trader = current.get(key) or last_known.get(key) or {}
        contact = contacts.get(key) or {}
        mapping = telegram["mappings"].get(key)
        key_exchange, tm_id, user_id = split_key(key)
        if not matches_exchange({"exchange": key_exchange}, exchange):
            continue
        rows.append({
            "key": key,
            "exchange": key_exchange,
            "tm_id": tm_id,
            "user_id": user_id,
            "user_name": trader.get("user_name") or contact.get("user_name"),
            "tm_name": trader.get("tm_name") or contact.get("tm_name"),
            "in_latest_report": key in current,
            "status": trader.get("status"),
            "otr": trader.get("otr"),
            "email": contact.get("email"),
            "email_enabled": bool(contact.get("email_enabled", True)) if contact.get("email") else False,
            "updated_at": contact.get("updated_at"),
            "telegram_linked": bool(mapping),
            "telegram_username": mapping.get("telegram_username") if mapping else None,
            "telegram_linked_at": mapping.get("linked_at") if mapping else None,
            "link_code_expires_at": pending_codes.get(key),
        })
    rows.sort(key=lambda r: (r["exchange"], r["tm_id"], r["user_id"]))
    return rows


def update_contact(exchange, tm_id, user_id, email, email_enabled=True, user_name=None, tm_name=None, stores=None):
    stores = stores or get_stores()
    tm_id, user_id = str(tm_id).strip(), str(user_id).strip()
    if not tm_id or not user_id:
        raise ContactError("TM ID and User ID are required")
    email = (email or "").strip()
    if email and not EMAIL_PATTERN.match(email):
        raise ContactError(f"{email!r} is not a valid email address")
    key = trader_key(exchange, tm_id, user_id)
    with stores.contacts.update() as data:
        existing = data["contacts"].get(key, {})
        data["contacts"][key] = {
            **existing,
            "exchange": exchange,
            "tm_id": tm_id,
            "user_id": user_id,
            "email": email or None,
            "email_enabled": bool(email_enabled),
            "user_name": user_name or existing.get("user_name"),
            "tm_name": tm_name or existing.get("tm_name"),
            "updated_at": iso_now(),
        }
        return data["contacts"][key]


def delete_contact(exchange, tm_id, user_id, stores=None):
    stores = stores or get_stores()
    with stores.contacts.update() as data:
        return data["contacts"].pop(trader_key(exchange, tm_id, user_id), None) is not None


def fill_names(rows, contacts):
    """Use names from Contacts where the report has none (NSE reports carry only IDs)."""
    result = []
    for row in rows:
        contact = contacts.get(row.get("key")) or {}
        missing = {f: contact.get(f) for f in ("user_name", "tm_name") if not row.get(f) and contact.get(f)}
        result.append({**row, **missing} if missing else row)
    return result


def trader_email(key, stores=None):
    stores = stores or get_stores()
    contact = stores.contacts.read()["contacts"].get(key) or {}
    if contact.get("email") and contact.get("email_enabled", True):
        return contact["email"]
    return None
