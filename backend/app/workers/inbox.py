"""Processes reports dropped into storage/inbox/ (manual or portal downloads), for any exchange."""
import logging
import time

from ..core.timeutil import iso_now

log = logging.getLogger(__name__)

IN_PROGRESS_SUFFIXES = (".part", ".partial", ".crdownload", ".download", ".tmp")
MIN_AGE_SECONDS = 5


def _ready_candidate(path):
    name = path.name.lower()
    return path.is_file() and not name.startswith((".", "~$")) and not name.endswith(IN_PROGRESS_SUFFIXES)


class InboxWatcher:
    def __init__(self, settings, stores, processor, clock=time.time):
        self.settings = settings
        self.stores = stores
        self.processor = processor
        self.clock = clock
        self._last_seen = {}

    def _snapshot(self):
        folder = self.settings.inbox_dir
        if not folder.exists():
            return {}
        result = {}
        for path in sorted(folder.rglob("*")):
            try:
                if _ready_candidate(path):
                    stat = path.stat()
                    result[path] = (stat.st_size, stat.st_mtime)
            except OSError:
                continue
        return result

    def _stable(self, snapshot):
        """Files unchanged since the previous scan and not modified in the last few seconds."""
        now = self.clock()
        return [path for path, (size, mtime) in snapshot.items()
                if size > 0 and self._last_seen.get(path) == (size, mtime) and now - mtime >= MIN_AGE_SECONDS]

    def _record(self, **values):
        with self.stores.worker.update() as data:
            inbox = dict(data.get("inbox") or {})
            inbox.update(values)
            data["inbox"] = inbox

    def scan_once(self):
        snapshot = self._snapshot()
        ready = self._stable(snapshot)
        self._last_seen = {path: info for path, info in snapshot.items() if path not in ready}
        waiting = len(snapshot) - len(ready)
        results = []
        for path in ready:
            name = path.name
            try:
                result = self.processor.process(path, name, source="inbox")
            except Exception as exc:
                log.exception("Inbox file %s could not be processed", name)
                result = {"status": "error", "message": f"{type(exc).__name__}: {exc}"}
            results.append(result)
            exchange = (result.get("report") or {}).get("exchange")
            self._record(last_file=name, last_exchange=exchange, last_status=result["status"],
                         last_message=result["message"], last_processed_at=iso_now())
            log.info("Inbox %s: %s - %s", name, result["status"], result["message"])
        self._record(last_scan_at=iso_now(), waiting=waiting)
        return results

    def run_cycle(self):
        try:
            return self.scan_once()
        except Exception:
            log.exception("Inbox scan failed")
            return []
