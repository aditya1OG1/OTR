import hashlib

from .exchanges import exchange_of

from .otr import CAUTION, COOLING_OFF, CRITICAL, NORMAL, STATUS_RANK, WARNING

CAUTION_EVENT = CAUTION
WARNING_EVENT = WARNING
CRITICAL_EVENT = CRITICAL
COOLING_OFF_EVENT = COOLING_OFF
DOWNGRADE_EVENT = "DOWNGRADE"
RECOVERY_EVENT = "RECOVERY"
RISING_EVENT = "RISING"
STILL_HIGH_EVENT = "STILL_HIGH"
EVENT_TYPES = (CAUTION_EVENT, WARNING_EVENT, CRITICAL_EVENT, COOLING_OFF_EVENT, RISING_EVENT, STILL_HIGH_EVENT, DOWNGRADE_EVENT,
               RECOVERY_EVENT)
RISING_MIN_STATUS = WARNING

CHANNELS = ("email", "telegram")
AUDIENCES = ("trader", "rms")


def detect_transition(previous, current):
    if previous == current or current not in STATUS_RANK:
        return None
    if previous not in STATUS_RANK:
        return None if current == NORMAL else current
    if STATUS_RANK[current] > STATUS_RANK[previous]:
        return current
    return RECOVERY_EVENT if current == NORMAL else DOWNGRADE_EVENT


def detect_event(previous_status, previous_otr, current_status, current_otr):
    transition = detect_transition(previous_status, current_status)
    if transition:
        return transition
    if previous_status != current_status or current_status not in STATUS_RANK:
        return None
    if STATUS_RANK[current_status] < STATUS_RANK[RISING_MIN_STATUS]:
        return None
    if not (isinstance(previous_otr, (int, float)) and isinstance(current_otr, (int, float))):
        return None
    if current_otr > previous_otr:
        return RISING_EVENT
    if current_otr < previous_otr:
        return STILL_HIGH_EVENT
    return None


def alert_id(report_sha, key, event_type):
    return hashlib.sha256(f"{report_sha}|{key}|{event_type}".encode("utf-8")).hexdigest()[:24]


def describe(event_type, previous, current, previous_otr=None, otr=None):
    if event_type == RISING_EVENT:
        change = f" from {previous_otr:.2f} to {otr:.2f}" if previous_otr is not None and otr is not None else ""
        return f"is still rising in the {current.replace('_', '-')} range{change}"
    if event_type == STILL_HIGH_EVENT:
        change = f" from {previous_otr:.2f} to {otr:.2f}" if previous_otr is not None and otr is not None else ""
        return f"reduced{change} but is still in the {current.replace('_', '-')} range"
    if event_type == RECOVERY_EVENT:
        return f"returned to NORMAL from {previous}"
    if event_type == DOWNGRADE_EVENT:
        return f"reduced from {previous} to {current}"
    before = f"was {previous}" if previous else "first report of the trading day"
    return f"entered {current.replace('_', '-')} range ({before})"


def build_alert(trader, previous, event_type, report_sha, source_file, created_at, delivery_plan, previous_otr=None,
                previous_total_trades=None, previous_total_requests=None):
    name = trader.get("user_name") or trader.get("user_id")
    exchange = exchange_of(trader)
    return {
        "id": alert_id(report_sha, trader["key"], event_type),
        "created_at": created_at,
        "event_type": event_type,
        "previous_status": previous,
        "status": trader["status"],
        "key": trader["key"],
        "exchange": exchange,
        "tm_id": trader["tm_id"],
        "tm_name": trader.get("tm_name"),
        "user_id": trader["user_id"],
        "user_name": trader.get("user_name"),
        "trade_date": trader.get("trade_date"),
        "otr": trader.get("otr"),
        "previous_otr": previous_otr,
        "final": trader.get("final"),
        "total_trades": trader.get("total_trades"),
        "previous_total_trades": previous_total_trades,
        "total_requests": trader.get("total_requests"),
        "previous_total_requests": previous_total_requests,
        "total_entry": trader.get("total_entry"),
        "total_modify": trader.get("total_modify"),
        "cancelled": trader.get("cancelled"),
        "report_sha256": report_sha,
        "source_file": source_file,
        "message": f"{exchange} OTR for {name} {describe(event_type, previous, trader['status'], previous_otr, trader.get('otr'))}. Current OTR: {trader.get('otr'):.2f}.",
        "deliveries": delivery_plan,
    }
