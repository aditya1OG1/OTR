"""Read models for the peak margin pages."""
from ..core.timeutil import parse_iso, utc_now
from ..domain.otr import split_key
from ..domain.peak_alerts import client_key, is_peak_key, over_threshold
from ..domain.peak_margin import OWN_ACCOUNT
from ..domain.peak_penalty import RULES, client_estimate
from .peak_processor import shortfall_history
from .queries import PEAK_KIND, filter_alerts
from .system_status import worker_status

AMOUNTS = ("im", "elm", "additional", "required", "collateral", "other_credit", "shortfall")


def _name(contacts, key, client):
    name = (contacts.get(key) or {}).get("user_name")
    return name or ("Own account (pro)" if client == OWN_ACCOUNT else None)


def thresholds(settings):
    return {"min_shortfall": settings.peak_alert_min_shortfall, "min_percent": settings.peak_alert_min_percent,
            "rise_percent": settings.peak_alert_rise_percent}


def fetch_status(settings, stores):
    worker = worker_status(settings, stores)
    peak = worker.get("peak") or {}
    return {
        "enabled": settings.peak_enabled,
        "configured": settings.sftp_configured,
        "running": worker["running"],
        "remote_dir": settings.peak_remote_dir,
        "date_folder_format": settings.peak_date_folder_format,
        "file_glob": settings.peak_file_glob,
        "penalty_file_glob": settings.peak_penalty_file_glob,
        **{k: peak.get(k) for k in ("last_poll_at", "last_poll_status", "last_poll_message", "last_error",
                                    "last_error_at", "last_processed_at")},
    }


def _pick_day(state, day):
    days = sorted(state.get("days", {}), reverse=True)
    if day in days:
        return day, days
    latest = (state.get("latest") or {}).get("trade_date")
    return (latest if latest in days else (days[0] if days else None)), days


def _client_row(settings, contacts, history, day, tm_id, code, info):
    last = info.get("last") or {}
    peak = info.get("peak") or {"shortfall": 0, "required": 0}
    key = client_key(tm_id, code)
    shortfall = last.get("shortfall") or 0
    return {
        "key": key,
        "client": code,
        "tm_id": tm_id,
        "name": _name(contacts, key, code),
        "own": code == OWN_ACCOUNT,
        # A field stored as None is unknown (older snapshot), so it stays None rather than ₹0.
        **{field: None if field in last and last[field] is None else last.get(field) or 0 for field in AMOUNTS},
        "snapshot_no": last.get("number"),
        "snapshot_time": last.get("time"),
        "peak": peak,
        "alert_open": info.get("alerted") is not None,
        "over_threshold": over_threshold(shortfall, last.get("required") or 0, settings),
        "estimate": client_estimate(peak, history, code, day),
    }


def _as_of(info, number):
    """The client's figures as of snapshot `number`: that file's amounts and the day peak up to it.

    Older snapshots keep only required, collateral and shortfall, so IM/ELM/Additional are unknown there.
    Returns None when the client is not in that file.
    """
    points = [p for p in info.get("series", []) if (p[0] or 0) <= number]
    point = next((p for p in points if p[0] == number), None)
    if point is None:
        return None
    top = max(points, key=lambda p: p[4])
    return {
        **info,
        "last": {"number": point[0], "time": point[1], "required": point[2], "collateral": point[3],
                 "other_credit": 0, "shortfall": point[4], "im": None, "elm": None, "additional": None},
        "peak": {"shortfall": top[4], "required": top[2], "number": top[0], "time": top[1]},
    }


def overview(settings, stores, day=None, snapshot=None):
    state = stores.peak_state.read()
    day, days = _pick_day(state, day)
    base = {"enabled": settings.peak_enabled, "thresholds": thresholds(settings), "rules": RULES, "days": days,
            "latest": state.get("latest"), "updated_at": state.get("updated_at"), "fetch": fetch_status(settings, stores)}
    if day is None:
        return {**base, "day": None, "snapshot": None, "snapshots": [], "clients": [], "totals": None}
    data = state["days"][day]
    contacts = stores.contacts.read()["contacts"]
    history = shortfall_history(state["days"])
    tm_id = data.get("tm_id")
    snapshots = data.get("snapshots", [])
    numbers = [s.get("number") for s in snapshots]
    # The newest file is the default and already stored in full; an older one is rebuilt from the series.
    if snapshot not in numbers[:-1]:
        snapshot = numbers[-1] if numbers else None
        infos = data.get("clients", {})
    else:
        infos = {code: row for code, info in data.get("clients", {}).items() if (row := _as_of(info, snapshot))}
    clients = [_client_row(settings, contacts, history, day, tm_id, code, info) for code, info in infos.items()]
    clients.sort(key=lambda c: (-c["shortfall"], -(c["peak"].get("shortfall") or 0), -c["required"], c["client"]))
    estimates = [c["estimate"] for c in clients]
    totals = {
        "clients": len(clients),
        "shortfall_clients": sum(1 for c in clients if c["shortfall"] > 0),
        "peak_clients": sum(1 for c in clients if (c["peak"].get("shortfall") or 0) > 0),
        "alert_clients": sum(1 for c in clients if c["over_threshold"]),
        "required": round(sum(c["required"] for c in clients), 2),
        "collateral": round(sum(c["collateral"] + c["other_credit"] for c in clients), 2),
        "shortfall": round(sum(c["shortfall"] for c in clients), 2),
        "peak_shortfall": round(sum(c["peak"].get("shortfall") or 0 for c in clients), 2),
        "penalty": round(sum(e["penalty"] for e in estimates), 2),
        "gst": round(sum(e["gst"] for e in estimates), 2),
    }
    return {**base, "day": day, "tm_id": tm_id, "snapshot": snapshot, "snapshots": snapshots, "clients": clients, "totals": totals}


def client_detail(settings, stores, client, day=None):
    state = stores.peak_state.read()
    day, _ = _pick_day(state, day)
    contacts = stores.contacts.read()["contacts"]
    history = shortfall_history(state.get("days", {}))
    days = []
    tm_id = None
    for d in sorted(state.get("days", {}), reverse=True):
        info = state["days"][d].get("clients", {}).get(client)
        if not info:
            continue
        tm_id = tm_id or state["days"][d].get("tm_id")
        peak = info.get("peak") or {}
        days.append({"day": d, "peak": peak, "estimate": client_estimate(peak, history, client, d)})
    if not days:
        return None
    current = state["days"].get(day, {}).get("clients", {}).get(client) or {}
    series = [dict(zip(("number", "time", "required", "collateral", "shortfall"), point)) for point in current.get("series", [])]
    key = client_key(tm_id, client)
    alerts = filter_alerts(stores.alerts.read()["alerts"], user_id=client, kind=PEAK_KIND)[:50]
    penalties = [r for r in stores.peak_penalties.read()["rows"] if r.get("client") == client and r.get("penalty")][:100]
    return {"client": client, "tm_id": tm_id, "key": key, "name": _name(contacts, key, client), "day": day,
            "series": series, "days": days[:30], "alerts": alerts, "penalties": penalties}


def list_contacts(stores):
    state = stores.peak_state.read()
    contacts = stores.contacts.read()["contacts"]
    telegram = stores.telegram.read()
    latest_day = (state.get("latest") or {}).get("trade_date")
    known = {}
    for d in sorted(state.get("days", {})):
        data = state["days"][d]
        for code, info in data.get("clients", {}).items():
            key = client_key(data.get("tm_id"), code)
            known[key] = {"last": info.get("last") or {}, "day": d}
    now = utc_now()
    pending = {c["key"]: c["expires_at"] for c in telegram.get("codes", {}).values()
               if (parse_iso(c.get("expires_at")) or now) > now}
    rows = []
    for key in dict.fromkeys(list(known) + [k for k in contacts if is_peak_key(k)]):
        _, tm_id, client = split_key(key)
        contact = contacts.get(key) or {}
        mapping = telegram["mappings"].get(key)
        seen = known.get(key) or {}
        rows.append({
            "key": key, "tm_id": tm_id, "client": client, "user_id": client, "name": _name(contacts, key, client),
            "own": client == OWN_ACCOUNT, "in_latest_day": seen.get("day") == latest_day and latest_day is not None,
            "last_seen_day": seen.get("day"), "shortfall": (seen.get("last") or {}).get("shortfall"),
            "required": (seen.get("last") or {}).get("required"),
            "user_name": contact.get("user_name"),
            "email": contact.get("email"),
            "email_enabled": bool(contact.get("email_enabled", True)) if contact.get("email") else False,
            "telegram_linked": bool(mapping),
            "telegram_username": mapping.get("telegram_username") if mapping else None,
            "telegram_linked_at": mapping.get("linked_at") if mapping else None,
            "link_code_expires_at": pending.get(key),
        })
    rows.sort(key=lambda r: (r["own"], r["client"]))
    return rows


def penalties(stores):
    data = stores.peak_penalties.read()
    contacts = stores.contacts.read()["contacts"]
    rows = [{**r, "name": _name(contacts, client_key(r.get("tm_id"), r.get("client")), r.get("client"))}
            for r in data["rows"]]
    rows.sort(key=lambda r: (r.get("penalty_date") or "", r.get("penalty") or 0), reverse=True)
    charged = [r for r in rows if r.get("penalty")]
    return {
        "updated_at": data.get("updated_at"),
        "files": data.get("files", []),
        "rows": rows[:2000],
        "totals": {"rows": len(rows), "charged": len(charged),
                   "penalty": round(sum(r["penalty"] for r in charged), 2),
                   "gst": round(sum(r.get("gst") or 0 for r in charged), 2),
                   "total": round(sum(r.get("total") or 0 for r in charged), 2)},
    }

