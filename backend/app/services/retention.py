import logging
import time

from ..core.config import get_settings

log = logging.getLogger(__name__)


def cleanup_old_files(settings=None):
    settings = settings or get_settings()
    cutoff = time.time() - settings.retention_days * 86400
    removed = 0
    for folder in (settings.incoming_dir, settings.processed_dir, settings.rejected_dir):  # never the inbox
        if not folder.exists():
            continue
        for path in folder.iterdir():
            try:
                if path.is_file() and path.stat().st_mtime < cutoff:
                    path.unlink()
                    removed += 1
            except OSError as exc:
                log.warning("Could not remove %s: %s", path.name, exc)
    if removed:
        log.info("Retention cleanup removed %d file(s) older than %d days", removed, settings.retention_days)
    return removed
