import logging
import re
import time
from datetime import datetime, timedelta, timezone

from ..core.timeutil import iso_now, utc_now
from .sftp_client import SftpClient

log = logging.getLogger(__name__)

TM_FILE_PATTERN = re.compile(r"^USER_REPORT_([^_]+)_", re.IGNORECASE)
DEFAULT_GROUP = "*"
IST = timezone(timedelta(hours=5, minutes=30))

STATUS_PRIORITY = ("rejected", "processed", "duplicate", "waiting", "idle")


def report_group(name):
    match = TM_FILE_PATTERN.match(name)
    return match.group(1) if match else DEFAULT_GROUP


def newest_per_group(files):
    newest = {}
    for item in files:
        group = report_group(item["name"])
        current = newest.get(group)
        if current is None or (item["mtime"], item["name"]) > (current["mtime"], current["name"]):
            newest[group] = item
    return newest


def _iso_from_epoch(value):
    return datetime.fromtimestamp(value, timezone.utc).isoformat(timespec="seconds") if value else None


def remote_key(item):
    return f"{item.get('path', item['name'])}|{item['size']}|{item['mtime']}"


def date_folders(date_format, lookback_days, now=None):
    if not date_format:
        return [""]
    today = (now or utc_now()).astimezone(IST)
    folders = []
    for offset in range(max(lookback_days, 0) + 1):
        name = (today - timedelta(days=offset)).strftime(date_format)
        if name not in folders:
            folders.append(name)
    return folders


class ReportPoller:
    def __init__(self, settings, stores, processor, client_factory=SftpClient, sleep=time.sleep, clock=utc_now):
        self.settings = settings
        self.stores = stores
        self.processor = processor
        self.client_factory = client_factory
        self.sleep = sleep
        self.clock = clock

    def _status(self, status, message, **extra):
        now = iso_now()
        with self.stores.worker.update() as data:
            data.update(last_poll_at=now, heartbeat_at=now, last_poll_status=status, last_poll_message=message, **extra)
            if status == "error":
                data.update(last_error=message, last_error_at=now)

    def _set_fetch(self, item=None, stage=None):
        current = None
        if item is not None:
            current = {"name": item["name"], "path": item.get("path", item["name"]), "size": item["size"],
                       "stage": stage, "since": iso_now()}
        with self.stores.worker.update() as data:
            data["current_fetch"] = current
            data["heartbeat_at"] = iso_now()

    def run_cycle(self):
        try:
            return self.poll_once()
        except Exception as exc:
            log.exception("Report fetch failed")
            self._status("error", f"{type(exc).__name__}: {exc}")
            return "error"
        finally:
            try:
                self._set_fetch(None)
            except Exception:
                log.exception("Could not clear current fetch")

    def _remote_latest(self, newest, states):
        return [
            {
                "group": group,
                "name": item["name"],
                "path": item.get("path", item["name"]),
                "size": item["size"],
                "modified_at": _iso_from_epoch(item["mtime"]),
                "state": states.get(group, "already processed"),
            }
            for group, item in sorted(newest.items())
        ]

    def poll_once(self):
        if not self.settings.sftp_configured:
            self._status("not_configured", "Report server credentials or SFTP_REMOTE_DIR are not configured")
            return "not_configured"
        seen = dict(self.stores.worker.read().get("last_remote_keys") or {})
        states = {}
        with self.client_factory(self.settings) as client:
            folders = date_folders(
                self.settings.sftp_date_folder_format, self.settings.sftp_date_folder_lookback_days, self.clock()
            )
            newest = newest_per_group(client.list_reports(folders))
            if not newest:
                where = ", ".join(f or self.settings.sftp_remote_dir for f in folders)
                self._status("idle", f"No file matching {self.settings.sftp_file_glob!r} in {where}", remote_latest=[])
                return "idle"
            pending = {g: item for g, item in newest.items() if remote_key(item) != seen.get(g)}
            if not pending:
                names = ", ".join(sorted(item["name"] for item in newest.values()))
                self._status("idle", f"No new report; latest: {names}", remote_latest=self._remote_latest(newest, states))
                return "idle"
            for group, item in pending.items():
                states[group] = "checking"
                self._set_fetch(item, "checking file is complete")
            self.sleep(self.settings.sftp_stable_wait_seconds)
            downloads = []
            messages = []
            for group, item in sorted(pending.items()):
                path = item.get("path", item["name"])
                again = client.stat(path)
                if (again["size"], again["mtime"]) != (item["size"], item["mtime"]):
                    states[group] = "still being written"
                    messages.append(f"waiting: {item['name']} is still being written")
                    continue
                self._set_fetch(item, "downloading")
                downloads.append((group, item, client.download(path, self.settings.incoming_dir, item["size"])))

        statuses = ["waiting"] * len(messages)
        for group, item, local in downloads:
            self._set_fetch(item, "processing")
            result = self.processor.process(
                local, item["name"], source=self.settings.transfer_protocol,
                remote_path=item.get("path", item["name"]), remote_modified_at=_iso_from_epoch(item["mtime"]),
            )
            seen[group] = remote_key(item)
            states[group] = result["status"]
            statuses.append(result["status"])
            messages.append(f"{result['status']}: {item['name']} - {result['message']}")
        overall = next(s for s in STATUS_PRIORITY + tuple(statuses) if s in statuses)
        extra = {"last_remote_keys": seen, "remote_latest": self._remote_latest(newest, states)}
        if downloads:
            extra["last_processed_at"] = iso_now()
        self._status("ok" if downloads else "waiting", " | ".join(messages), **extra)
        return overall
