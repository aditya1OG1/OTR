from ..core.timeutil import parse_iso
from ..domain.exchanges import matches_exchange
from ..domain.otr import STATUS_RANK, STATUSES
from ..storage.stores import get_stores

SORTABLE_TRADER_FIELDS = ("exchange", "otr", "final", "total_trades", "total_requests", "user_name", "tm_id", "user_id", "status")


def summarize(traders):
    counts = {status: 0 for status in STATUSES}
    for trader in traders:
        counts[trader.get("status")] = counts.get(trader.get("status"), 0) + 1
    return {"total": len(traders), **{status.lower(): counts[status] for status in STATUSES}}


def _matches(text, *values):
    needle = text.casefold()
    return any(needle in str(v or "").casefold() for v in values)


def by_exchange(items, exchange):
    return [item for item in items if matches_exchange(item, exchange)]


def filter_traders(traders, search=None, status=None, tm_id=None, sort="otr", order="desc", exchange=None):
    rows = by_exchange(traders, exchange)
    if search:
        rows = [t for t in rows if _matches(search, t.get("user_name"), t.get("tm_name"), t.get("tm_id"), t.get("user_id"))]
    if status:
        wanted = {s.strip().upper() for s in status.split(",") if s.strip()}
        rows = [t for t in rows if t.get("status") in wanted]
    if tm_id:
        rows = [t for t in rows if str(t.get("tm_id")) == str(tm_id)]
    sort = sort if sort in SORTABLE_TRADER_FIELDS else "otr"

    def sort_key(t):
        if sort == "status":
            return (STATUS_RANK.get(t.get("status"), -1), t.get("otr") or 0)
        value = t.get(sort)
        return (0, value) if isinstance(value, (int, float)) else (1, str(value or "").casefold())

    rows.sort(key=sort_key, reverse=(order != "asc"))
    return rows


def delivery_overview(alert):
    deliveries = alert.get("deliveries", [])
    states = {d.get("status") for d in deliveries}
    if "pending" in states:
        return "pending"
    if "failed" in states:
        return "failed"
    if "sent" in states:
        return "sent"
    return "not_sent"


OTR_KIND = "otr"
PEAK_KIND = "peak_margin"


def alert_kind(alert):
    return alert.get("kind") or OTR_KIND


def filter_alerts(alerts, search=None, event_type=None, status=None, delivery=None, tm_id=None, user_id=None,
                  date_from=None, date_to=None, exchange=None, kind=OTR_KIND):
    """Alerts matching the filters. kind: "otr" (default), "peak_margin", or None for every kind."""
    rows = by_exchange(alerts, exchange)
    if kind:
        rows = [a for a in rows if alert_kind(a) == kind]
    if search:
        rows = [a for a in rows if _matches(search, a.get("user_name"), a.get("tm_name"), a.get("tm_id"), a.get("user_id"), a.get("message"))]
    if event_type:
        wanted = {s.strip().upper() for s in event_type.split(",") if s.strip()}
        rows = [a for a in rows if a.get("event_type") in wanted]
    if status:
        wanted = {s.strip().upper() for s in status.split(",") if s.strip()}
        rows = [a for a in rows if a.get("status") in wanted]
    if delivery:
        rows = [a for a in rows if delivery_overview(a) == delivery]
    if tm_id:
        rows = [a for a in rows if str(a.get("tm_id")) == str(tm_id)]
    if user_id:
        rows = [a for a in rows if str(a.get("user_id")) == str(user_id)]
    start = parse_iso(date_from) if date_from else None
    end = parse_iso(date_to) if date_to else None
    if start or end:
        filtered = []
        for alert in rows:
            created = parse_iso(alert.get("created_at"))
            if created is None:
                continue
            if start and created < start:
                continue
            if end and created > end:
                continue
            filtered.append(alert)
        rows = filtered
    return [{**a, "delivery_overview": delivery_overview(a)} for a in rows]


def load_traders(stores=None):
    stores = stores or get_stores()
    return stores.trader_state.read()
