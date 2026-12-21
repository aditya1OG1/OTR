import logging
from datetime import timedelta

from ..core.timeutil import iso_now, parse_iso, utc_now
from ..services.contacts import trader_email
from ..services.telegram_links import find_chat_id
from . import messages, peak_messages
from .email_sender import EmailSender
from .errors import DeliveryError
from .policy import DISABLED, FAILED, PENDING, SENT, SKIPPED, disabled_reason
from .telegram_client import TelegramClient

log = logging.getLogger(__name__)

MAX_BACKOFF_SECONDS = 1800


def backoff_seconds(attempts, retry_after=None):
    if retry_after:
        return int(retry_after) + 1
    return min(MAX_BACKOFF_SECONDS, 30 * (2 ** max(attempts - 1, 0)))


class NotificationDispatcher:
    def __init__(self, settings, stores, email_sender=None, telegram_client=None):
        self.settings = settings
        self.stores = stores
        self.email = email_sender or EmailSender(settings)
        self.telegram = telegram_client or TelegramClient(settings.telegram_bot_token)

    def run_forever(self, stop_event):
        log.info("Notification dispatcher started")
        while not stop_event.is_set():
            try:
                self.run_once()
            except Exception:
                log.exception("Notification dispatch cycle failed")
            stop_event.wait(self.settings.notify_poll_seconds)
        log.info("Notification dispatcher stopped")

    def due_deliveries(self, now=None):
        now = now or utc_now()
        due = []
        for alert in self.stores.alerts.read()["alerts"]:
            for delivery in alert.get("deliveries", []):
                if delivery.get("status") != PENDING:
                    continue
                next_at = parse_iso(delivery.get("next_attempt_at"))
                if next_at is None or next_at <= now:
                    due.append((alert, delivery["channel"], delivery["audience"]))
        return due

    def run_once(self, now=None):
        due = self.due_deliveries(now)
        for alert, channel, audience in due:
            self.deliver(alert, channel, audience)
        return len(due)

    def deliver(self, alert, channel, audience):
        reason = disabled_reason(self.settings, channel, audience)
        if reason:
            self._persist(alert["id"], channel, audience, lambda d: d.update(status=DISABLED, last_error=reason))
            return DISABLED
        try:
            target = self._resolve_target(alert, channel, audience)
            if target is None:
                who = "Client" if peak_messages.is_peak_alert(alert) else "Trader"
                note = f"{who} has no email on file" if channel == "email" else f"{who} Telegram not linked"
                self._persist(alert["id"], channel, audience, lambda d: d.update(status=SKIPPED, last_error=note))
                return SKIPPED
            self._send(alert, channel, audience, target)
        except DeliveryError as exc:
            return self._record_failure(alert, channel, audience, str(exc), exc.permanent, exc.retry_after)
        except Exception as exc:
            log.exception("Unexpected %s/%s delivery failure for alert %s", channel, audience, alert["id"])
            return self._record_failure(alert, channel, audience, f"Unexpected error: {exc}", False, None)
        sent_at = iso_now()
        target_text = ", ".join(target) if isinstance(target, (list, tuple)) else str(target)
        self._persist(alert["id"], channel, audience,
                      lambda d: d.update(status=SENT, sent_at=sent_at, target=target_text, last_error=None,
                                         attempts=int(d.get("attempts") or 0) + 1))
        log.info("Sent %s %s notification for alert %s", channel, audience, alert["id"])
        return SENT

    def _resolve_target(self, alert, channel, audience):
        if channel == "email":
            if audience == "rms":
                return list(self.settings.email_rms_recipients)
            email = trader_email(alert["key"], stores=self.stores)
            return [email] if email else None
        if audience == "rms":
            return self.settings.telegram_rms_chat_id
        return find_chat_id(alert["key"], stores=self.stores)

    def _send(self, alert, channel, audience, target):
        if peak_messages.is_peak_alert(alert):
            self._send_peak(alert, channel, audience, target)
            return
        if channel == "email":
            body = messages.trader_text(alert, emoji=False) if audience == "trader" else messages.rms_text(alert, emoji=False)
            self.email.send(target, messages.email_subject(alert, audience), body)
            return
        if audience == "trader":
            self.telegram.send_message(target, messages.trader_text(alert))
        else:
            linked = find_chat_id(alert["key"], stores=self.stores) is not None
            self.telegram.send_message(target, messages.rms_text(alert, trader_telegram_linked=linked))

    def _send_peak(self, alert, channel, audience, target):
        if channel == "email":
            body = (peak_messages.client_text(alert, emoji=False) if audience == "trader"
                    else peak_messages.rms_text(alert, emoji=False))
            self.email.send(target, peak_messages.email_subject(alert, audience), body)
        elif audience == "trader":
            self.telegram.send_message(target, peak_messages.client_text(alert))
        else:
            linked = find_chat_id(alert["key"], stores=self.stores) is not None
            self.telegram.send_message(target, peak_messages.rms_text(alert, client_telegram_linked=linked))

    def _record_failure(self, alert, channel, audience, error, permanent, retry_after):
        outcome = {}

        def apply(delivery):
            attempts = int(delivery.get("attempts") or 0) + 1
            delivery["attempts"] = attempts
            delivery["last_error"] = error[:500]
            if permanent or attempts >= self.settings.notify_max_attempts:
                delivery["status"] = FAILED
            else:
                delay = backoff_seconds(attempts, retry_after)
                delivery["next_attempt_at"] = (utc_now() + timedelta(seconds=delay)).isoformat(timespec="seconds")
            outcome["status"] = delivery["status"]

        self._persist(alert["id"], channel, audience, apply)
        status = outcome.get("status", PENDING)
        log.warning("%s %s delivery for alert %s %s: %s", channel, audience, alert["id"],
                    "failed permanently" if status == FAILED else "will retry", error)
        return status

    def _persist(self, alert_id, channel, audience, apply):
        with self.stores.alerts.update() as data:
            for alert in data["alerts"]:
                if alert["id"] != alert_id:
                    continue
                for delivery in alert.get("deliveries", []):
                    if delivery["channel"] == channel and delivery["audience"] == audience:
                        apply(delivery)
                        return


def retry_failed_deliveries(stores, alert_id):
    now = iso_now()
    count = 0
    with stores.alerts.update() as data:
        for alert in data["alerts"]:
            if alert["id"] != alert_id:
                continue
            for delivery in alert.get("deliveries", []):
                if delivery.get("status") in (FAILED, SKIPPED):
                    delivery.update(status=PENDING, attempts=0, next_attempt_at=now, last_error=None)
                    count += 1
            return count
    return None


def send_test_notification(settings, channel, email_sender=None, telegram_client=None):
    reason = disabled_reason(settings, channel, "rms")
    if reason:
        raise DeliveryError(reason, permanent=True)
    if channel == "email":
        sender = email_sender or EmailSender(settings)
        sender.send(list(settings.email_rms_recipients), "OTR email integration test", messages.test_text("email"))
        return f"Test email sent to {len(settings.email_rms_recipients)} RMS recipient(s)"
    client = telegram_client or TelegramClient(settings.telegram_bot_token)
    client.send_message(settings.telegram_rms_chat_id, messages.test_text("Telegram"))
    return "Test message sent to the RMS Telegram group"
