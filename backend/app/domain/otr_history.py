"""Daily member OTR history, used for rules that look back over several trading days (NSE cooling-off and
repeat-penalty suspension).

Shape: {"exchanges": {EXCH: {"days": [sorted trading days], "members": {tm_id: {day: record}}}}}.
A trading day is any day for which a report of that exchange was received.
"""

KEEP_DAYS = 60


def empty_history():
    return {"exchanges": {}}


def record_member_days(history, exchange, entries, updated_at):
    """entries: [(tm_id, day, {"otr", "orders", "trades", "chargeable", "cooling_off_day"})]. Later reports of the
    same day replace earlier ones, so the last report of the day is what counts."""
    book = history.setdefault("exchanges", {}).setdefault(exchange, {"days": [], "members": {}})
    for tm_id, day, values in entries:
        if not day:
            continue
        if day not in book["days"]:
            book["days"] = sorted(book["days"] + [day])
        book["members"].setdefault(str(tm_id), {})[day] = {**values, "updated_at": updated_at}
    _prune(book)
    return history


def _prune(book):
    keep = set(book["days"][-KEEP_DAYS:])
    book["days"] = [d for d in book["days"] if d in keep]
    for tm_id in list(book["members"]):
        days = {d: r for d, r in book["members"][tm_id].items() if d in keep}
        if days:
            book["members"][tm_id] = days
        else:
            del book["members"][tm_id]


def window_stats(history, exchange, tm_id, day, window_days, today=None):
    """Counts over the last `window_days` trading days up to and including `day`. `today` (this day's values)
    is counted even if it has not been saved to the history yet."""
    book = ((history or {}).get("exchanges") or {}).get(exchange) or {}
    known = set(book.get("days", []))
    if day and today is not None:
        known.add(day)
    days = sorted(d for d in known if day is None or d <= day)[-window_days:]
    records = dict((book.get("members") or {}).get(str(tm_id)) or {})
    if day and today is not None:
        records[day] = today
    present = [records[d] for d in days if d in records]
    return {
        "window_days": window_days,
        "days_with_data": len(days),
        "cooling_off_days": sum(1 for r in present if r.get("cooling_off_day")),
        "penalised_days": sum(1 for r in present if r.get("chargeable")),
        "first_day": days[0] if days else None,
    }
