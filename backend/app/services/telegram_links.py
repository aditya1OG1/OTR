import hashlib
import secrets
from datetime import timedelta

from ..core.config import get_settings
from ..core.timeutil import iso_now, parse_iso, utc_now
from ..domain.exchanges import exchange_of
from ..domain.otr import split_key, trader_key
from ..domain.peak_alerts import is_peak_key
from ..storage.stores import get_stores

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class LinkError(ValueError):
    pass


def _normalise_code(code):
    return "".join(ch for ch in str(code).upper() if ch.isalnum())


def _hash_code(code):
    return hashlib.sha256(_normalise_code(code).encode("utf-8")).hexdigest()


def _purge_expired(data):
    now = utc_now()
    data["codes"] = {h: c for h, c in data["codes"].items() if (parse_iso(c.get("expires_at")) or now) > now}


def _peak_client_known(stores, key):
    _, tm_id, client = split_key(key)
    return any(day.get("tm_id") == tm_id and client in day.get("clients", {})
               for day in stores.peak_state.read().get("days", {}).values())


def known_trader(stores, key):
    if is_peak_key(key) and _peak_client_known(stores, key):
        return True
    state = stores.trader_state.read()
    if key in (state.get("last_known") or {}):
        return True
    return key in stores.contacts.read()["contacts"]


def create_link_code(exchange, tm_id, user_id, settings=None, stores=None):
    settings = settings or get_settings()
    stores = stores or get_stores()
    tm_id, user_id = str(tm_id).strip(), str(user_id).strip()
    if not tm_id or not user_id:
        raise LinkError("TM ID and User ID are required")
    key = trader_key(exchange, tm_id, user_id)
    if not known_trader(stores, key):
        who = f"Client {user_id}" if is_peak_key(key) else f"{exchange} trader TM ID {tm_id} / User ID {user_id}"
        raise LinkError(f"{who} is not known. Process a report or add a contact first.")
    raw = "".join(secrets.choice(CODE_ALPHABET) for _ in range(8))
    code = f"{raw[:4]}-{raw[4:]}"
    expires_at = (utc_now() + timedelta(hours=settings.telegram_link_code_hours)).isoformat(timespec="seconds")
    with stores.telegram.update() as data:
        _purge_expired(data)
        data["codes"] = {h: c for h, c in data["codes"].items() if c.get("key") != key}
        data["codes"][_hash_code(code)] = {
            "key": key,
            "exchange": exchange,
            "tm_id": tm_id,
            "user_id": user_id,
            "created_at": iso_now(),
            "expires_at": expires_at,
        }
    return code, expires_at


def redeem_link_code(code, chat_id, telegram_user=None, stores=None):
    stores = stores or get_stores()
    chat_id = str(chat_id)
    telegram_user = telegram_user or {}
    with stores.telegram.update() as data:
        _purge_expired(data)
        record = data["codes"].get(_hash_code(code))
        if not record:
            return False, "That linking code is invalid, expired or already used. Contact RMS for a new code."
        key = record["key"]
        for mapped_key, mapping in data["mappings"].items():
            if str(mapping.get("chat_id")) == chat_id and mapped_key != key:
                return False, "This Telegram account is already linked to another trader. Contact RMS."
        current = data["mappings"].get(key)
        if current and str(current.get("chat_id")) != chat_id:
            return False, "This trader is already linked to another Telegram account. Contact RMS."
        data["mappings"][key] = {
            "exchange": exchange_of(record),
            "tm_id": record["tm_id"],
            "user_id": record["user_id"],
            "chat_id": chat_id,
            "telegram_username": telegram_user.get("username"),
            "telegram_name": " ".join(filter(None, [telegram_user.get("first_name"), telegram_user.get("last_name")])) or None,
            "linked_at": iso_now(),
        }
        data["codes"].pop(_hash_code(code), None)
    if is_peak_key(key):
        return True, (f"Linked to peak margin client {record['user_id']} (TM ID {record['tm_id']}). "
                      "You will receive your peak margin alerts here.")
    return True, (
        f"Linked to {exchange_of(record)} User ID {record['user_id']} (TM ID {record['tm_id']}). "
        "You will receive your OTR alerts here."
    )


def unlink(exchange, tm_id, user_id, stores=None):
    stores = stores or get_stores()
    key = trader_key(exchange, tm_id, user_id)
    with stores.telegram.update() as data:
        removed = data["mappings"].pop(key, None)
        data["codes"] = {h: c for h, c in data["codes"].items() if c.get("key") != key}
    return removed is not None


def find_chat_id(key, stores=None):
    stores = stores or get_stores()
    mapping = stores.telegram.read()["mappings"].get(key)
    return str(mapping["chat_id"]) if mapping else None


def link_status_text(chat_id, stores=None):
    stores = stores or get_stores()
    for key, mapping in stores.telegram.read()["mappings"].items():
        if str(mapping.get("chat_id")) == str(chat_id):
            if is_peak_key(key):
                return f"Your Telegram account is linked.\nPeak margin client: {mapping['user_id']}\nTM ID: {mapping['tm_id']}"
            return (f"Your Telegram account is linked.\nExchange: {exchange_of(mapping)}\n"
                    f"TM ID: {mapping['tm_id']}\nUser ID: {mapping['user_id']}")
    return "Your Telegram account is not linked. Ask RMS for a one-time linking code, then send /link CODE."
