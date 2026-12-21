from datetime import timedelta
from functools import lru_cache

from ..core.security import verify_password
from ..core.timeutil import parse_iso, utc_now
from ..domain.exchanges import EXCHANGES, MCX, matches_exchange
from ..domain.otr import thresholds_from
from ..notifications.policy import PENDING, channel_summary
from ..storage.stores import get_stores

WEAK_PASSWORDS = ("", "password", "admin", "otradmin", "changeme", "change_me", "123456", "12345678", "admin123")
MIN_PASSWORD_LENGTH = 10


@lru_cache(maxsize=4)
def _hash_is_weak(password_hash):
    return any(verify_password(candidate, password_hash) for candidate in WEAK_PASSWORDS if candidate)


def password_is_weak(settings):
    from ..storage.stores import get_stores
    if get_stores().auth.read().get("password_hash"):
        return False  # set from the dashboard, where strength is checked
    if settings.dashboard_password_hash:
        return _hash_is_weak(settings.dashboard_password_hash)
    plain = settings.dashboard_password
    return plain.lower() in WEAK_PASSWORDS or len(plain) < MIN_PASSWORD_LENGTH


def worker_status(settings, stores):
    worker = stores.worker.read()
    heartbeat = parse_iso(worker.get("heartbeat_at"))
    running = bool(
        worker.get("pid") and heartbeat and utc_now() - heartbeat < timedelta(seconds=120)
    )
    return {**worker, "running": running, "poll_seconds": settings.sftp_poll_seconds}


def delivery_counts(stores, exchange=None):
    counts = {}
    for alert in stores.alerts.read()["alerts"]:
        if not matches_exchange(alert, exchange):
            continue
        for delivery in alert.get("deliveries", []):
            status = delivery.get("status")
            counts[status] = counts.get(status, 0) + 1
    return counts


def build_warnings(settings, worker, counts, exchange=None):
    """Warnings for one exchange tab (None = all). MCX server warnings are not shown on NSE/BSE tabs."""
    warnings = []
    if password_is_weak(settings):
        warnings.append("Dashboard password is weak. Change it with Change password (key icon next to your name, bottom left).")
    if exchange in (None, MCX) and not settings.sftp_configured:
        warnings.append("MCX SFTP is not configured. Reports can be uploaded from the Reports page or saved to the inbox folder.")
    if not worker["running"]:
        warnings.append("Worker service is not running; report fetching and notifications are paused.")
    if not (settings.email_enabled or settings.telegram_enabled):
        warnings.append("No notification channel is enabled.")
    if counts.get("failed"):
        warnings.append(f"{counts['failed']} notification delivery(ies) failed. Review the Alerts page.")
    if counts.get(PENDING) and not worker["running"]:
        warnings.append(f"{counts[PENDING]} notification(s) are waiting for the worker.")
    return warnings


def inbox_status(settings, worker):
    return {"path": str(settings.inbox_dir), "poll_seconds": settings.inbox_poll_seconds, **(worker.get("inbox") or {})}


def system_status(settings, stores=None, exchange=None):
    stores = stores or get_stores()
    worker = worker_status(settings, stores)
    counts = delivery_counts(stores, exchange)
    return {
        "exchange": exchange,
        "worker": worker,
        "sftp": {
            "configured": settings.sftp_configured,
            "protocol": settings.transfer_protocol,
            "host": settings.sftp_host,
            "port": settings.sftp_port,
            "remote_dir": settings.sftp_remote_dir,
            "file_glob": settings.sftp_file_glob,
        },
        "channels": channel_summary(settings),
        "deliveries": counts,
        "thresholds": thresholds_from(settings).as_dict(),
        "thresholds_by_exchange": {code: thresholds_from(settings, code).as_dict() for code in EXCHANGES},
        "inbox": inbox_status(settings, worker),
        "retention_days": settings.retention_days,
        "peak": peak_status(settings, worker),
        "warnings": build_warnings(settings, worker, counts, exchange),
    }


def peak_status(settings, worker):
    peak = worker.get("peak") or {}
    return {
        "enabled": settings.peak_enabled,
        "remote_dir": settings.peak_remote_dir,
        "date_folder_format": settings.peak_date_folder_format,
        "file_glob": settings.peak_file_glob,
        "penalty_file_glob": settings.peak_penalty_file_glob,
        "min_shortfall": settings.peak_alert_min_shortfall,
        "min_percent": settings.peak_alert_min_percent,
        "rise_percent": settings.peak_alert_rise_percent,
        **{k: peak.get(k) for k in ("last_poll_at", "last_poll_status", "last_poll_message", "last_error", "last_error_at")},
    }


def fetch_status(settings, stores):
    worker = worker_status(settings, stores)
    keys = ("running", "poll_seconds", "last_poll_at", "last_poll_status", "last_poll_message", "last_processed_at",
            "last_error", "last_error_at", "current_fetch", "remote_latest", "poll_requested_at")
    return {
        **{key: worker.get(key) for key in keys},
        "inbox": inbox_status(settings, worker),
        "configured": settings.sftp_configured,
        "protocol": settings.transfer_protocol,
        "host": settings.sftp_host,
        "port": settings.sftp_port,
        "remote_dir": settings.sftp_remote_dir,
        "date_folder_format": settings.sftp_date_folder_format,
        "file_glob": settings.sftp_file_glob,
    }
