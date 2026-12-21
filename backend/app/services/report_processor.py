import hashlib
import logging
import re
import shutil
from datetime import datetime
from pathlib import Path

from ..core.config import get_settings
from ..core.timeutil import iso_now
from ..domain.alert_engine import build_alert, detect_event
from ..domain.exchanges import exchange_of
from ..domain.otr import thresholds_from
from ..domain.otr_history import record_member_days
from ..domain.penalty import member_day_entries, trader_charges, trading_day
from ..domain.report_parser import ReportValidationError, detect_exchange, parse_report_file
from ..notifications.policy import TERMINAL_STATUSES, plan_deliveries
from ..storage.jsonstore import atomic_copy
from ..storage.stores import get_stores
from .contacts import fill_names

log = logging.getLogger(__name__)

PROCESSED = "processed"
REJECTED = "rejected"
DUPLICATE = "duplicate"
REPORT_REGISTRY_LIMIT = 1000
LATEST_PREFIX = "otr_latest_"


def latest_report_name(exchange, source_name=""):
    """storage/latest/otr_latest_<exchange><ext>: the newest valid report of each exchange."""
    suffix = Path(str(source_name)).suffix.lower() or ".txt"
    return f"{LATEST_PREFIX}{exchange.lower()}{suffix}"


def find_latest_report(latest_dir, exchange):
    matches = sorted(Path(latest_dir).glob(f"{LATEST_PREFIX}{exchange.lower()}.*"), key=lambda p: p.stat().st_mtime)
    return matches[-1] if matches else None


def sha256_file(path):
    digest = hashlib.sha256()
    with Path(path).open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def safe_file_name(name):
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(str(name)).name).strip("._")
    return cleaned[:150] or "report.txt"


def archive_file(path, folder, source_name):
    """Move a handled file into folder with a timestamped, safe name."""
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{datetime.now():%Y%m%d_%H%M%S_%f}_{safe_file_name(source_name)}"
    shutil.move(str(path), str(target))
    return target


def is_new_trading_day(previous_trade_date, current_trade_date):
    previous_day = trading_day(previous_trade_date)
    current_day = trading_day(current_trade_date)
    return bool(previous_day and current_day and previous_day != current_day)


def _report_summary(record):
    keys = ("id", "exchange", "sha256", "file_name", "source", "remote_path", "size", "tm_ids", "trade_dates",
            "row_count", "processed_at", "alerts_created", "stored_as")
    return {key: record.get(key) for key in keys}


def prune_alerts(alerts, limit):
    if len(alerts) <= limit:
        return alerts
    kept = alerts[:limit]
    for alert in alerts[limit:]:
        if any(d.get("status") not in TERMINAL_STATUSES for d in alert.get("deliveries", [])):
            kept.append(alert)
    return kept


class ReportProcessor:
    def __init__(self, settings=None, stores=None):
        self.settings = settings or get_settings()
        self.stores = stores or get_stores()

    def process(self, path, source_name, source="sftp", remote_path=None, remote_modified_at=None):
        path = Path(path)
        with self.stores.pipeline_lock():
            digest = sha256_file(path)
            existing = self._find_report(digest)
            if existing:
                path.unlink(missing_ok=True)
                log.info("Skipped %s: identical content already handled as %s", source_name, existing["status"])
                return {"status": DUPLICATE, "report": existing, "alerts_created": 0,
                        "message": f"Identical report already {existing['status']} at {existing['processed_at']}"}

            now = iso_now()
            record = {
                "id": digest[:16],
                "exchange": None,
                "sha256": digest,
                "file_name": source_name,
                "source": source,
                "remote_path": remote_path,
                "remote_modified_at": remote_modified_at,
                "size": path.stat().st_size,
                "processed_at": now,
                "status": None,
                "row_count": 0,
                "tm_ids": [],
                "trade_dates": [],
                "alerts_created": 0,
                "errors": [],
                "warnings": [],
                "stored_as": None,
            }

            try:
                parsed = parse_report_file(path, lambda exchange: thresholds_from(self.settings, exchange))
            except ReportValidationError as exc:
                exchange = exc.exchange or self._guess_exchange(path)
                stored = self._archive(path, self.settings.rejected_dir, source_name)
                record.update(status=REJECTED, exchange=exchange, errors=exc.errors[:50], stored_as=stored.name)
                self._register(record)
                log.warning("Rejected %s: %s", source_name, exc)
                return {"status": REJECTED, "report": record, "alerts_created": 0, "message": str(exc)}

            stored = self._archive(path, self.settings.processed_dir, source_name)
            self._replace_latest(stored, parsed.exchange, source_name)
            top = max(parsed.rows, key=lambda row: row["otr"])
            record.update(max_otr=top["otr"], max_otr_status=top["status"])
            record.update(status=PROCESSED, exchange=parsed.exchange, row_count=parsed.row_count, tm_ids=parsed.tm_ids,
                          trade_dates=parsed.trade_dates, warnings=parsed.warnings[:50], stored_as=stored.name)
            alerts = self._apply(parsed, record, now)
            record["alerts_created"] = len(alerts)
            self._register(record)
            log.info("Processed %s %s: %d trader rows, %d alert(s)", parsed.exchange, source_name, parsed.row_count,
                     len(alerts))
            for warning in parsed.warnings:
                log.warning("%s: %s", source_name, warning)
            message = f"Processed {parsed.exchange} report: {parsed.row_count} trader rows, {len(alerts)} new alert(s)"
            if parsed.warnings:
                message += f"; {len(parsed.warnings)} warning(s)"
            return {"status": PROCESSED, "report": record, "alerts_created": len(alerts), "message": message}

    def _record_history(self, rows, now):
        """Save each member's OTR for the day, for rules that look back over 30 trading days."""
        with self.stores.otr_history.update() as history:
            by_exchange = {}
            for exchange, tm_id, day, values in member_day_entries(rows):
                by_exchange.setdefault(exchange, []).append((tm_id, day, values))
            for exchange, entries in by_exchange.items():
                record_member_days(history, exchange, entries, now)
            return dict(history)

    @staticmethod
    def _guess_exchange(path):
        try:
            return detect_exchange(Path(path).read_bytes()[:4096].decode("utf-8", "replace"))
        except OSError:
            return None

    def _replace_latest(self, stored, exchange, source_name):
        latest_dir = self.settings.latest_dir
        for old in latest_dir.glob(f"{LATEST_PREFIX}{exchange.lower()}.*"):
            old.unlink(missing_ok=True)
        atomic_copy(stored, latest_dir / latest_report_name(exchange, source_name))

    def _find_report(self, digest):
        for report in self.stores.reports.read()["reports"]:
            if report.get("sha256") == digest:
                return report
        return None

    def _archive(self, path, folder, source_name):
        return archive_file(path, folder, source_name)

    def _register(self, record):
        with self.stores.reports.update() as data:
            data["reports"] = [record] + [r for r in data["reports"] if r.get("sha256") != record["sha256"]]
            data["reports"] = data["reports"][:REPORT_REGISTRY_LIMIT]

    def _apply(self, parsed, record, now):
        state = self.stores.trader_state.read()
        last_known = dict(state.get("last_known") or {})
        exchange = parsed.exchange
        report_tms = set(parsed.tm_ids)
        traders = [t for t in state.get("traders") or []
                   if not (exchange_of(t) == exchange and t.get("tm_id") in report_tms)]
        new_alerts = []
        rows = fill_names(parsed.rows, self.stores.contacts.read()["contacts"])
        history = self._record_history(rows, now)
        charges = trader_charges(rows, history)
        for row in rows:
            previous = last_known.get(row["key"]) or {}
            if is_new_trading_day(previous.get("trade_date"), row.get("trade_date")):
                previous = {}
            previous_status = previous.get("status")
            if previous_status == row["status"] and previous.get("status_since"):
                status_since = previous["status_since"]
            else:
                status_since = now
            traders.append({**row, "previous_status": previous_status, "status_since": status_since})
            previous_otr = previous.get("otr")
            event_type = detect_event(previous_status, previous_otr, row["status"], row["otr"])
            if event_type:
                alert = build_alert(
                    row, previous_status, event_type, record["sha256"], record["file_name"], now,
                    plan_deliveries(self.settings, now), previous_otr=previous_otr,
                    previous_total_trades=previous.get("total_trades"),
                    previous_total_requests=previous.get("total_requests"),
                )
                alert["charge"] = charges.get(row["key"])
                new_alerts.append(alert)
            last_known[row["key"]] = {
                "exchange": exchange,
                "tm_id": row["tm_id"],
                "tm_name": row["tm_name"],
                "user_id": row["user_id"],
                "user_name": row["user_name"],
                "status": row["status"],
                "otr": row["otr"],
                "total_trades": row.get("total_trades"),
                "total_requests": row.get("total_requests"),
                "trade_date": row["trade_date"],
                "status_since": status_since,
                "updated_at": now,
            }

        with self.stores.alerts.update() as data:
            existing_ids = {alert["id"] for alert in data["alerts"]}
            fresh = [alert for alert in new_alerts if alert["id"] not in existing_ids]
            data["alerts"] = prune_alerts(fresh + data["alerts"], self.settings.alert_history_limit)

        reports_by_exchange = dict(state.get("reports_by_exchange") or {})
        reports_by_exchange[exchange] = _report_summary(record)
        self.stores.trader_state.write({
            "updated_at": now,
            "report": _report_summary(record),
            "reports_by_exchange": reports_by_exchange,
            "traders": traders,
            "last_known": last_known,
        })
        return new_alerts
