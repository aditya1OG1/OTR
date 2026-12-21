import logging
import os
import signal
import sys
import threading
import time

from ..core.config import get_settings
from ..core.logging import configure_logging
from ..core.timeutil import iso_now, parse_iso
from ..notifications.dispatcher import NotificationDispatcher
from ..notifications.telegram_bot import TelegramBotPoller
from ..notifications.telegram_client import TelegramClient
from ..services.peak_processor import PeakMarginProcessor
from ..services.report_processor import ReportProcessor
from ..services.retention import cleanup_old_files
from ..storage.filelock import FileLock, LockTimeout
from ..storage.migrations import migrate_exchange_keys
from ..storage.stores import get_stores
from .ftps_client import client_factory_for
from .inbox import InboxWatcher
from .watch_folders import FolderWatcher
from .peak_poller import PeakMarginPoller
from .poller import ReportPoller

log = logging.getLogger("app.worker")

HEARTBEAT_SECONDS = 30
WAKE_CHECK_SECONDS = 5


def _start_thread(name, target, stop_event):
    thread = threading.Thread(target=target, args=(stop_event,), name=name, daemon=True)
    thread.start()
    return thread


def _install_signal_handlers(stop_event):
    def handler(signum, _frame):
        log.info("Received signal %s; stopping", signum)
        stop_event.set()

    for name in ("SIGINT", "SIGTERM", "SIGBREAK"):
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), handler)


def _poll_requested(stores, since):
    requested = parse_iso(stores.worker.read().get("poll_requested_at"))
    return requested is not None and requested > since


def run(stop_event=None):
    configure_logging("worker")
    settings = get_settings()
    stores = get_stores()
    stop_event = stop_event or threading.Event()
    _install_signal_handlers(stop_event)

    singleton = FileLock(settings.state_dir / "worker_singleton", timeout=2)
    try:
        singleton.__enter__()
    except LockTimeout:
        log.error("Another OTR worker is already running; exiting")
        return 2

    try:
        migrate_exchange_keys(stores)
        with stores.worker.update() as data:
            data.update(pid=os.getpid(), started_at=iso_now(), heartbeat_at=iso_now(), stopped_at=None)

        telegram_client = TelegramClient(settings.telegram_bot_token)
        dispatcher = NotificationDispatcher(settings, stores, telegram_client=telegram_client)
        _start_thread("notification-dispatcher", dispatcher.run_forever, stop_event)
        if settings.telegram_enabled and settings.telegram_configured:
            _start_thread("telegram-bot", TelegramBotPoller(settings, stores, telegram_client).run_forever, stop_event)
        else:
            log.info("Telegram bot polling not started (TELEGRAM_ENABLED=false or no token)")

        processor = ReportProcessor(settings, stores)
        poller = ReportPoller(settings, stores, processor, client_factory=client_factory_for(settings))
        peak = PeakMarginPoller(settings, stores, PeakMarginProcessor(settings, stores), client_factory_for(settings))
        inbox = InboxWatcher(settings, stores, processor)
        folders = FolderWatcher(settings, stores)
        if folders.enabled:
            log.info("Watching %s for %s", ", ".join(map(str, settings.watch_folders)), ", ".join(settings.watch_patterns))
        log.info("Worker started; polling MCX %s://%s:%s every %s seconds; inbox %s every %s seconds",
                 settings.transfer_protocol, settings.sftp_host, settings.sftp_port, settings.sftp_poll_seconds,
                 settings.inbox_dir, settings.inbox_poll_seconds)
        if peak.enabled:
            log.info("Peak margin: %s in %s<%s>; alert from shortfall ₹%s", settings.peak_file_glob,
                     settings.peak_remote_dir.rstrip("/") + "/", settings.peak_date_folder_format, f"{settings.peak_alert_min_shortfall:,.0f}")
        next_inbox = 0.0

        while not stop_event.is_set():
            cycle_started = parse_iso(iso_now())
            poller.run_cycle()
            peak.run_cycle()
            try:
                cleanup_old_files(settings)
            except Exception:
                log.exception("Retention cleanup failed")
            next_poll = time.monotonic() + settings.sftp_poll_seconds
            last_beat = time.monotonic()
            while not stop_event.is_set() and time.monotonic() < next_poll:
                if time.monotonic() >= next_inbox:
                    folders.run_cycle()
                    inbox.run_cycle()
                    next_inbox = time.monotonic() + settings.inbox_poll_seconds
                stop_event.wait(WAKE_CHECK_SECONDS)
                if _poll_requested(stores, cycle_started):
                    log.info("Immediate SFTP poll requested from dashboard")
                    break
                if time.monotonic() - last_beat >= HEARTBEAT_SECONDS:
                    with stores.worker.update() as data:
                        data["heartbeat_at"] = iso_now()
                    last_beat = time.monotonic()
    finally:
        try:
            with stores.worker.update() as data:
                data.update(stopped_at=iso_now(), pid=None)
        except Exception:
            log.exception("Could not record worker shutdown")
        singleton.__exit__(None, None, None)
        log.info("Worker stopped")
    return 0


if __name__ == "__main__":
    sys.exit(run())
