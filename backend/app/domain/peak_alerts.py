"""When a client's peak margin shortfall raises an alert, and what the alert holds."""
import hashlib

from .exchanges import MCX

KIND = "peak_margin"
KEY_PREFIX = "PM"
SHORTFALL = "PM_SHORTFALL"
INCREASED = "PM_INCREASED"
CLEARED = "PM_CLEARED"
EVENT_TYPES = (SHORTFALL, INCREASED, CLEARED)


def client_key(tm_id, client):
    return f"{KEY_PREFIX}|{str(tm_id).strip()}|{str(client).strip()}"


def is_peak_key(key):
    return str(key or "").startswith(f"{KEY_PREFIX}|")


def over_threshold(shortfall, required, settings):
    if shortfall <= 0 or shortfall < settings.peak_alert_min_shortfall:
        return False
    if settings.peak_alert_min_percent and required:
        return shortfall / required * 100 >= settings.peak_alert_min_percent
    return True


def detect(alerted_shortfall, shortfall, required, settings):
    """Event for a snapshot, given the shortfall last alerted today (None when no open alert)."""
    over = over_threshold(shortfall, required, settings)
    if over and alerted_shortfall is None:
        return SHORTFALL
    if over and shortfall >= alerted_shortfall * (1 + settings.peak_alert_rise_percent / 100) and shortfall > alerted_shortfall:
        return INCREASED
    if not over and alerted_shortfall is not None:
        return CLEARED
    return None


def alert_id(file_sha, key, event_type):
    return hashlib.sha256(f"{file_sha}|{key}|{event_type}".encode("utf-8")).hexdigest()[:24]


def _money(value):
    return f"₹{value:,.2f}"


def describe(event_type, client_label, row, previous):
    if event_type == SHORTFALL:
        return f"Peak margin shortfall for {client_label}: {_money(row['shortfall'])} against margin {_money(row['required'])}."
    if event_type == INCREASED:
        return f"Peak margin shortfall for {client_label} increased from {_money(previous)} to {_money(row['shortfall'])}."
    if row["shortfall"] > 0:
        return f"Peak margin shortfall for {client_label} reduced to {_money(row['shortfall'])}, below the alert level."
    return f"Peak margin shortfall for {client_label} is cleared."


def build_alert(event_type, snapshot, row, record, *, client_name, previous_shortfall, day_peak, penalty,
                created_at, delivery_plan):
    key = client_key(snapshot.tm_id, row["client"])
    label = f"{client_name} ({row['client']})" if client_name else row["client"]
    share = row["shortfall"] / row["required"] if row["required"] else None
    return {
        "id": alert_id(record["sha256"], key, event_type),
        "kind": KIND,
        "created_at": created_at,
        "event_type": event_type,
        "status": "SHORTFALL" if row["shortfall"] > 0 else "CLEAR",
        "key": key,
        "exchange": MCX,
        "tm_id": snapshot.tm_id,
        "user_id": row["client"],
        "client": row["client"],
        "user_name": client_name,
        "trade_date": snapshot.trade_date,
        "snapshot_time": snapshot.time,
        "snapshot_no": snapshot.number,
        "im": row["im"],
        "elm": row["elm"],
        "additional": row["additional"],
        "required": row["required"],
        "collateral": row["collateral"],
        "other_credit": row["other_credit"],
        "shortfall": row["shortfall"],
        "shortfall_share": round(share, 4) if share is not None else None,
        "previous_shortfall": previous_shortfall,
        "day_peak": day_peak,
        "penalty": penalty,
        "report_sha256": record["sha256"],
        "source_file": record["file_name"],
        "message": describe(event_type, label, row, previous_shortfall),
        "deliveries": delivery_plan,
    }
