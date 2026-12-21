"""Fetch MCX peak margin snapshots and penalty files from the dated folders on the MCX server.

Every snapshot of the day matters (the penalty is on the day's highest shortfall), so all new files are
processed in order, not just the newest. Alerts are raised only for today's newest snapshot, so catching up
after a restart does not send a burst of stale alerts.
"""
import logging
import time

from ..core.timeutil import iso_now, utc_now
from ..domain.peak_margin import PEAK_NAME, is_peak_file
from .poller import IST, _iso_from_epoch, date_folders

log = logging.getLogger(__name__)


def _file_day(name):
    match = PEAK_NAME.search(name)
    if not match:
        return None
    raw = match.group("date")
    return f"{raw[:4]}-{raw[4:6]}-{raw[6:]}"


def _signature(item):
    return f"{item['size']}|{item['mtime']}"


def _sort_key(item):
    match = PEAK_NAME.search(item["name"])
    return (_file_day(item["name"]) or "", int(match.group("no")) if match else 0, item["name"])


class PeakMarginPoller:
    def __init__(self, settings, stores, processor, client_factory, sleep=time.sleep, clock=utc_now):
        self.settings = settings
        self.stores = stores
        self.processor = processor
        self.client_factory = client_factory
        self.sleep = sleep
        self.clock = clock

    @property
    def enabled(self):
        return self.settings.peak_enabled and self.settings.sftp_configured

    def _status(self, status, message, **extra):
        now = iso_now()
        with self.stores.worker.update() as data:
            peak = dict(data.get("peak") or {})
            peak.update(last_poll_at=now, last_poll_status=status, last_poll_message=message, **extra)
            if status == "error":
                peak.update(last_error=message, last_error_at=now)
            data["peak"] = peak
            data["heartbeat_at"] = now

    def run_cycle(self):
        if not self.enabled:
            return "disabled"
        try:
            return self.poll_once()
        except Exception as exc:
            log.exception("Peak margin fetch failed")
            self._status("error", f"{type(exc).__name__}: {exc}")
            return "error"

    def poll_once(self):
        s = self.settings
        seen = dict((self.stores.worker.read().get("peak") or {}).get("seen") or {})
        folders = date_folders(s.peak_date_folder_format, s.peak_lookback_days, self.clock())
        today = self.clock().astimezone(IST).date().isoformat()
        results = []
        with self.client_factory(s) as client:
            listed = client.list_files(s.peak_remote_dir, folders, (s.peak_file_glob, s.peak_penalty_file_glob))
            pending = sorted((f for f in listed if seen.get(f["path"]) != _signature(f)), key=_sort_key)
            if not pending:
                latest = max((f for f in listed if is_peak_file(f["name"])), key=_sort_key, default=None)
                self._status("idle", f"No new file; latest snapshot: {latest['name']}" if latest
                             else f"No peak margin file yet in {', '.join(folders)}", seen=self._trim(seen, listed))
                return "idle"
            self.sleep(s.sftp_stable_wait_seconds)
            ready = []
            for item in pending:
                again = client.stat(item["path"])
                if (again["size"], again["mtime"]) == (item["size"], item["mtime"]):
                    ready.append((item, client.download(item["path"], s.incoming_dir, item["size"])))
        newest_today = max((item["name"] for item, _ in ready if is_peak_file(item["name"]) and _file_day(item["name"]) == today),
                           key=lambda n: _sort_key({"name": n}), default=None)
        for item, local in ready:
            result = self.processor.process(
                local, item["name"], source=s.transfer_protocol, remote_path=item["path"],
                remote_modified_at=_iso_from_epoch(item["mtime"]), notify=item["name"] == newest_today,
            )
            seen[item["path"]] = _signature(item)
            results.append(f"{result['status']}: {item['name']}")
        waiting = len(pending) - len(ready)
        message = " | ".join(results) + (f" | {waiting} file(s) still being written" if waiting else "")
        extra = {"last_processed_at": iso_now()} if ready else {}
        self._status("ok" if ready else "waiting", message, seen=self._trim(seen, listed), **extra)
        return "ok" if ready else "waiting"

    @staticmethod
    def _trim(seen, listed):
        """Forget files that are no longer in the folders being checked."""
        current = {f["path"] for f in listed}
        return {path: sig for path, sig in seen.items() if path in current}
