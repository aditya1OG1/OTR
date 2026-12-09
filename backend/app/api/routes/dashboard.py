from fastapi import APIRouter, Depends, HTTPException, Query

from ...domain.exchanges import EXCHANGES
from ...domain.otr import trader_key
from ...domain.penalty import member_estimates, rules, with_charges
from ...domain.penalty_rules import SUPPORTED_EXCHANGES
from ...services.contacts import fill_names
from ...services.queries import by_exchange, filter_alerts, filter_traders, summarize
from ...services.system_status import system_status
from ..deps import AuthUser, Exchange, ExchangePath, settings_dep, stores_dep

router = APIRouter(dependencies=[AuthUser])


def _brief(alert):
    return {k: v for k, v in alert.items() if k != "deliveries"}


def _latest_report(state, exchange):
    by_exchange_reports = state.get("reports_by_exchange") or {}
    return by_exchange_reports.get(exchange) if exchange else state.get("report")


def _exchange_summaries(traders):
    return {code: summarize(by_exchange(traders, code)) for code in EXCHANGES}


@router.get("/dashboard")
def dashboard(exchange=Exchange, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    state = stores.trader_state.read()
    every = fill_names(state.get("traders", []), stores.contacts.read()["contacts"])
    history = stores.otr_history.read()
    traders = with_charges(filter_traders(every, sort="otr", order="desc", exchange=exchange), history)
    alerts = filter_alerts(stores.alerts.read()["alerts"], exchange=exchange)[:10]
    return {
        "exchange": exchange,
        "updated_at": state.get("updated_at"),
        "report": _latest_report(state, exchange),
        "reports_by_exchange": state.get("reports_by_exchange") or {},
        "summary": summarize(traders),
        "by_exchange": _exchange_summaries(every),
        "traders": traders,
        "recent_alerts": [_brief(a) for a in alerts],
        "system": system_status(settings, stores, exchange),
    }


@router.get("/traders")
def traders(
    search: str | None = None,
    status: str | None = None,
    tm_id: str | None = None,
    sort: str = "otr",
    order: str = Query("desc", pattern="^(asc|desc)$"),
    exchange=Exchange,
    stores=Depends(stores_dep),
):
    state = stores.trader_state.read()
    named = fill_names(state.get("traders", []), stores.contacts.read()["contacts"])
    rows = filter_traders(with_charges(named, stores.otr_history.read()), search, status, tm_id, sort, order, exchange)
    return {"updated_at": state.get("updated_at"), "report": _latest_report(state, exchange), "total": len(rows),
            "items": rows}


@router.get("/traders/{exchange}/{tm_id}/{user_id}")
def trader_detail(tm_id: str, user_id: str, exchange=ExchangePath, stores=Depends(stores_dep)):
    key = trader_key(exchange, tm_id, user_id)
    state = stores.trader_state.read()
    current = next((t for t in with_charges(state.get("traders", []), stores.otr_history.read())
                    if t.get("key") == key), None)
    last_known = (state.get("last_known") or {}).get(key)
    if not current and not last_known:
        raise HTTPException(404, "Trader not found")
    history = filter_alerts(stores.alerts.read()["alerts"], tm_id=tm_id, user_id=user_id, exchange=exchange)
    return {"trader": current, "last_known": last_known, "in_latest_report": current is not None, "alerts": history}


@router.get("/penalty")
def penalty(exchange=Exchange, stores=Depends(stores_dep)):
    state = stores.trader_state.read()
    supported = exchange is None or exchange in SUPPORTED_EXCHANGES
    traders = by_exchange(state.get("traders", []), exchange)
    members = member_estimates(traders, stores.otr_history.read()) if supported else []
    return {
        "exchange": exchange,
        "supported": supported,
        "updated_at": state.get("updated_at"),
        "report": _latest_report(state, exchange),
        "rules_by_exchange": rules(exchange) if supported else {},
        "members": members,
        "totals": {
            "members": len(members),
            "chargeable": sum(1 for m in members if m["estimate"]["chargeable"]),
            "cooling_off": sum(1 for m in members if m["estimate"]["cooling_off"]),
            "suspension_risk": sum(1 for m in members if m["estimate"]["suspension_risk"]),
            "low": round(sum(m["estimate"]["low"] for m in members), 2),
            "high": round(sum(m["estimate"]["high"] for m in members), 2),
        },
    }
