from fastapi import APIRouter, Depends, HTTPException, Query

from ...notifications.dispatcher import retry_failed_deliveries
from ...services.queries import filter_alerts
from ..deps import AuthUser, Exchange, stores_dep

router = APIRouter(dependencies=[AuthUser])


@router.get("")
def list_alerts(
    search: str | None = None,
    event_type: str | None = None,
    status: str | None = None,
    delivery: str | None = Query(None, pattern="^(pending|failed|sent|not_sent)$"),
    tm_id: str | None = None,
    user_id: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    kind: str = Query("otr", pattern="^(otr|peak_margin|all)$"),
    exchange=Exchange,
    stores=Depends(stores_dep),
):
    rows = filter_alerts(stores.alerts.read()["alerts"], search, event_type, status, delivery, tm_id, user_id,
                         date_from, date_to, exchange, kind=None if kind == "all" else kind)
    return {"total": len(rows), "limit": limit, "offset": offset, "items": rows[offset:offset + limit]}


@router.post("/{alert_id}/retry")
def retry_alert(alert_id: str, stores=Depends(stores_dep)):
    count = retry_failed_deliveries(stores, alert_id)
    if count is None:
        raise HTTPException(404, "Alert not found")
    return {"requeued": count}
