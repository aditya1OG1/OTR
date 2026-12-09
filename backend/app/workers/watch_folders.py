"""Copies report files from other folders (e.g. the browser's Downloads folder) into storage/inbox/.

The user downloads the NSE OTR file from the member portal in their normal browser; this picks it up from
WATCH_FOLDERS by name (WATCH_PATTERNS) and copies it to the inbox, where InboxWatcher processes it. The
original file is never moved or changed. Each file is copied once (same name, size and time).
"""
import fnmatch
import logging
import shutil
import time

from ..core.timeutil import iso_now
from .inbox import IN_PROGRESS_SUFFIXES, MIN_AGE_SECONDS

log = logging.getLogger(__name__)


class FolderWatcher:
    def __init__(self, settings, stores, clock=time.time):
        self.settings = settings
        self.stores = stores
        self.clock = clock

    @property
    def enabled(self):
        return bool(self.settings.watch_folders)

    def _matches(self, name):
        lower = name.lower()
        if lower.endswith(IN_PROGRESS_SUFFIXES):
            return False
        return any(fnmatch.fnmatch(lower, pattern.lower()) for pattern in self.settings.watch_patterns)

    def _candidates(self):
        now = self.clock()
        max_age = self.settings.watch_max_age_days * 86400
        for folder in self.settings.watch_folders:
            try:
                entries = list(folder.iterdir())
            except OSError:
                continue
            for path in entries:
                try:
                    if not path.is_file() or not self._matches(path.name):
                        continue
                    stat = path.stat()
                except OSError:
                    continue
                age = now - stat.st_mtime
                if stat.st_size > 0 and MIN_AGE_SECONDS <= age <= max_age:
                    yield path, [stat.st_size, int(stat.st_mtime)]

    def _target(self, name):
        inbox = self.settings.inbox_dir
        inbox.mkdir(parents=True, exist_ok=True)
        target = inbox / name
        n = 1
        while target.exists():
            target = inbox / f"{target.stem.split('__')[0]}__{n}{target.suffix}"
            n += 1
        return target

    def scan_once(self):
        if not self.enabled:
            return []
        with self.stores.worker.update() as data:
            state = dict(data.get("watch_folders") or {})
            copied = dict(state.get("copied") or {})
            found, done = {}, []
            for path, signature in self._candidates():
                key = str(path)
                found[key] = signature
                if copied.get(key) == signature:
                    continue
                target = self._target(path.name)
                try:
                    shutil.copy2(path, target)
                except OSError as exc:
                    log.warning("Could not copy %s to the inbox: %s", path, exc)
                    continue
                log.info("Copied %s to the inbox", path)
                done.append(path.name)
                state.update(last_copied=path.name, last_copied_at=iso_now())
            state["copied"] = found
            state["last_scan_at"] = iso_now()
            data["watch_folders"] = state
        return done

    def run_cycle(self):
        try:
            return self.scan_once()
        except Exception:
            log.exception("Watch-folder scan failed")
            return []
