"""Process MCX peak margin snapshot files and MCX penalty files into the peak margin state."""
import logging
from pathlib import Path

from ..core.config import get_settings
from ..core.timeutil import iso_now
from ..domain import peak_alerts
from ..domain.peak_margin import PeakFileError, is_peak_file, is_penalty_file, parse_peak_file, parse_penalty_file
from ..domain.peak_penalty import client_estimate
from ..notifications.policy import plan_deliveries
from ..storage.stores import get_stores
from .report_processor import (DUPLICATE, PROCESSED, REJECTED, REPORT_REGISTRY_LIMIT, archive_file, prune_alerts,
                               sha256_file)

log = logging.getLogger(__name__)

DETAIL_DAYS = 5          # days that keep every snapshot per client (older days keep only the day's peak)
PENALTY_ROW_LIMIT = 20000


def shortfall_history(days):
    """{day: {client: peak shortfall}} for the penalty repeat rules."""
    return {day: {c: (info.get("peak") or {}).get("shortfall") or 0 for c, info in data.get("clients", {}).items()}
            for day, data in days.items()}


def _order(item):
    return (item.get("number") or 0, item.get("time") or "")


def _prune_days(days, keep):
    ordered = sorted(days)
    for day in ordered[:-keep]:
        days.pop(day, None)
    for day in ordered[-keep:-DETAIL_DAYS]:
        for info in days[day].get("clients", {}).values():
            info.pop("series", None)


class PeakMarginProcessor:
    def __init__(self, settings=None, stores=None):
        self.settings = settings or get_settings()
        self.stores = stores or get_stores()

    def process(self, path, source_name, source="ftps", remote_path=None, remote_modified_at=None, notify=True):
        path = Path(path)
        with self.stores.pipeline_lock():
            digest = sha256_file(path)
            existing = next((r for r in self.stores.peak_reports.read()["reports"] if r.get("sha256") == digest), None)
            if existing:
                path.unlink(missing_ok=True)
                return {"status": DUPLICATE, "report": existing, "alerts_created": 0,
                        "message": f"Identical file already {existing['status']} at {existing['processed_at']}"}
            record = {
                "id": digest[:16], "sha256": digest, "file_name": source_name, "kind": None, "source": source,
                "remote_path": remote_path, "remote_modified_at": remote_modified_at, "size": path.stat().st_size,
                "processed_at": iso_now(), "status": None, "trade_date": None, "snapshot_time": None,
                "snapshot_no": None, "row_count": 0, "alerts_created": 0, "errors": [], "warnings": [], "stored_as": None,
            }
            try:
                if is_peak_file(source_name):
                    record["kind"] = "peak_margin"
                    snapshot = parse_peak_file(path, source_name)
                elif is_penalty_file(source_name):
                    record["kind"] = "penalty"
                    penalties = parse_penalty_file(path)
                else:
                    raise PeakFileError([f"{source_name} is not an MCX peak margin or penalty file"])
            except PeakFileError as exc:
                stored = archive_file(path, self.settings.rejected_dir, source_name)
                record.update(status=REJECTED, errors=exc.errors[:50], stored_as=stored.name, message=str(exc)[:300])
                self._register(record)
                log.warning("Rejected %s: %s", source_name, exc)
                return {"status": REJECTED, "report": record, "alerts_created": 0, "message": str(exc)}

            stored = archive_file(path, self.settings.processed_dir, source_name)
            record.update(status=PROCESSED, stored_as=stored.name)
            if record["kind"] == "penalty":
                self._apply_penalties(penalties, record)
                record.update(row_count=len(penalties), trade_date=next((r["trade_date"] for r in penalties), None))
                charged = sum(1 for r in penalties if r["penalty"] > 0)
                message = f"Processed MCX penalty file: {len(penalties)} rows, {charged} with a penalty"
            else:
                alerts = self._apply_snapshot(snapshot, record, notify)
                short = sum(1 for r in snapshot.rows if r["shortfall"] > 0)
                record.update(row_count=len(snapshot.rows), trade_date=snapshot.trade_date, snapshot_time=snapshot.time,
                              snapshot_no=snapshot.number, alerts_created=len(alerts), warnings=snapshot.warnings[:50],
                              shortfall_clients=short, total_shortfall=round(sum(r["shortfall"] for r in snapshot.rows), 2))
                message = (f"Processed peak margin snapshot {snapshot.number or ''} ({snapshot.time}): "
                           f"{len(snapshot.rows)} clients, {short} with a shortfall, {len(alerts)} alert(s)")
            record["message"] = message
            self._register(record)
            log.info("%s %s", source_name, message)
            return {"status": PROCESSED, "report": record, "alerts_created": record["alerts_created"], "message": message}

    def _register(self, record):
        with self.stores.peak_reports.update() as data:
            data["reports"] = ([record] + [r for r in data["reports"] if r.get("sha256") != record["sha256"]])[
                :REPORT_REGISTRY_LIMIT]

    def _apply_penalties(self, penalties, record):
        with self.stores.peak_penalties.update() as data:
            key = lambda r: (r["penalty_date"], r["trade_date"], r["tm_id"], r["client"], r["type"])  # noqa: E731
            fresh = {key(r) for r in penalties}
            data["rows"] = ([{**r, "file_name": record["file_name"]} for r in penalties]
                            + [r for r in data["rows"] if key(r) not in fresh])[:PENALTY_ROW_LIMIT]
            data["files"] = ([{"file_name": record["file_name"], "processed_at": record["processed_at"],
                               "rows": len(penalties),
                               "penalty_date": next((r["penalty_date"] for r in penalties), None)}] + [f for f in data["files"] if f["file_name"] != record["file_name"]])[:200]
            data["updated_at"] = record["processed_at"]

    def _apply_snapshot(self, snapshot, record, notify):
        now = record["processed_at"]
        contacts = self.stores.contacts.read()["contacts"]
        new_alerts = []
        with self.stores.peak_state.update() as state:
            days = state.setdefault("days", {})
            day = days.setdefault(snapshot.trade_date, {"tm_id": snapshot.tm_id, "snapshots": [], "clients": {}})
            summary = {
                "number": snapshot.number, "time": snapshot.time, "file_name": record["file_name"],
                "sha256": record["sha256"], "processed_at": now, "clients": len(snapshot.rows),
                "shortfall_clients": sum(1 for r in snapshot.rows if r["shortfall"] > 0),
                "required": round(sum(r["required"] for r in snapshot.rows), 2),
                "shortfall": round(sum(r["shortfall"] for r in snapshot.rows), 2),
            }
            day["snapshots"] = sorted([s for s in day["snapshots"] if s.get("number") != snapshot.number or s.get("time") != snapshot.time]
                                      + [summary], key=_order)
            latest_of_day = _order(summary) >= _order(day["snapshots"][-1])
            for row in snapshot.rows:
                info = day["clients"].setdefault(row["client"], {"series": [], "peak": None, "alerted": None})
                point = {"number": snapshot.number, "time": snapshot.time}
                info["series"] = sorted([p for p in info.get("series", []) if p[0] != snapshot.number]
                                        + [[snapshot.number, snapshot.time, row["required"],
                                            round(row["collateral"] + row["other_credit"], 2), row["shortfall"]]],
                                        key=lambda p: (p[0] or 0, p[1]))
                peak = info.get("peak")
                if peak is None or row["shortfall"] > peak["shortfall"]:
                    info["peak"] = {"shortfall": row["shortfall"], "required": row["required"], **point}
                if latest_of_day:
                    info["last"] = {**row, **point}
            history = shortfall_history(days)
            if notify:
                plan = plan_deliveries(self.settings, now)
                for row in snapshot.rows:
                    info = day["clients"][row["client"]]
                    event = peak_alerts.detect(info.get("alerted"), row["shortfall"], row["required"], self.settings)
                    if not event:
                        continue
                    key = peak_alerts.client_key(snapshot.tm_id, row["client"])
                    penalty = client_estimate(info["peak"], history, row["client"], snapshot.trade_date)
                    new_alerts.append(peak_alerts.build_alert(
                        event, snapshot, row, record, client_name=(contacts.get(key) or {}).get("user_name"),
                        previous_shortfall=info.get("alerted"), day_peak=info["peak"], penalty=penalty,
                        created_at=now, delivery_plan=[dict(d) for d in plan],
                    ))
                    info["alerted"] = None if event == peak_alerts.CLEARED else row["shortfall"]
            _prune_days(days, self.settings.peak_history_days)
            state["updated_at"] = now
            latest = state.get("latest")
            candidate = {"trade_date": snapshot.trade_date, "time": snapshot.time, "number": snapshot.number,
                         "tm_id": snapshot.tm_id, "file_name": record["file_name"], "processed_at": now,
                         "sha256": record["sha256"]}
            if not latest or (latest["trade_date"], latest.get("number") or 0, latest["time"]) <= (
                    snapshot.trade_date, snapshot.number or 0, snapshot.time):
                state["latest"] = candidate
        if new_alerts:
            with self.stores.alerts.update() as data:
                existing = {a["id"] for a in data["alerts"]}
                fresh = [a for a in new_alerts if a["id"] not in existing]
                data["alerts"] = prune_alerts(fresh + data["alerts"], self.settings.alert_history_limit)
        return new_alerts
