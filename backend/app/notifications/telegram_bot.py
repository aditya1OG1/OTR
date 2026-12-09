import logging

from ..services.telegram_links import link_status_text, redeem_link_code
from .errors import DeliveryError

log = logging.getLogger(__name__)

HELP_TEXT = (
    "OTR Alerts commands:\n"
    "/start - show your chat ID and instructions\n"
    "/link CODE - link your trader identity using the one-time code from RMS\n"
    "/status - check whether this account is linked\n"
    "/help - show this help"
)


class TelegramBotPoller:
    def __init__(self, settings, stores, client):
        self.settings = settings
        self.stores = stores
        self.client = client

    def run_forever(self, stop_event):
        log.info("Telegram bot polling started")
        while not stop_event.is_set():
            try:
                self.poll_once()
            except DeliveryError as exc:
                log.warning("Telegram polling error: %s", exc)
                stop_event.wait(30 if exc.permanent else 10)
            except Exception:
                log.exception("Telegram polling failed")
                stop_event.wait(15)
        log.info("Telegram bot polling stopped")

    def poll_once(self):
        offset = int(self.stores.telegram.read().get("update_offset") or 0)
        updates = self.client.call("getUpdates", {
            "offset": offset,
            "timeout": self.settings.telegram_poll_timeout,
            "allowed_updates": ["message"],
        }, timeout=self.settings.telegram_poll_timeout + 15) or []
        for update in updates:
            try:
                self.handle_update(update)
            except Exception:
                log.exception("Failed to handle Telegram update %s", update.get("update_id"))
            with self.stores.telegram.update() as data:
                data["update_offset"] = max(int(data.get("update_offset") or 0), int(update.get("update_id", 0)) + 1)
        return len(updates)

    def handle_update(self, update):
        message = update.get("message") or {}
        chat = message.get("chat") or {}
        chat_id = str(chat.get("id", ""))
        text = (message.get("text") or "").strip()
        if not chat_id or not text.startswith("/"):
            return
        parts = text.split()
        command = parts[0].split("@")[0].lower()
        args = parts[1:]

        if command == "/chatid":
            self.client.send_message(chat_id, f"This Telegram chat ID is: {chat_id}")
            return
        if chat.get("type") != "private":
            if command == "/start":
                self.client.send_message(chat_id, "OTR bot is active in this group. Use /chatid to get the group ID.")
            return
        if command == "/start":
            self.client.send_message(
                chat_id,
                "Welcome to OTR Alerts.\n\n"
                f"Your Telegram chat ID: {chat_id}\n"
                "To receive your alerts, ask RMS for a one-time linking code and send /link CODE.\n"
                "Use /status to check your link.",
            )
        elif command == "/link":
            if not args:
                self.client.send_message(chat_id, "Usage: /link YOUR-CODE")
                return
            ok, reply = redeem_link_code(" ".join(args), chat_id, message.get("from") or {}, stores=self.stores)
            self.client.send_message(chat_id, reply)
            if ok:
                log.info("Telegram chat linked through one-time code")
        elif command == "/status":
            self.client.send_message(chat_id, link_status_text(chat_id, stores=self.stores))
        elif command == "/help":
            self.client.send_message(chat_id, HELP_TEXT)
        else:
            self.client.send_message(chat_id, "Unknown command. Use /help.")
