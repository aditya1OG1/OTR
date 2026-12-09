from fastapi import APIRouter, Depends, HTTPException

from ...core.timeutil import iso_now
from ...notifications.dispatcher import send_test_notification
from ...notifications.errors import DeliveryError
from ...schemas.requests import TestNotificationRequest
from ...services.system_status import system_status
from ..deps import AuthUser, Exchange, settings_dep, stores_dep

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/system/status", dependencies=[AuthUser])
def status(exchange=Exchange, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    return system_status(settings, stores, exchange)


@router.post("/system/poll-now", dependencies=[AuthUser])
def poll_now(stores=Depends(stores_dep)):
    requested = iso_now()
    with stores.worker.update() as data:
        data["poll_requested_at"] = requested
    return {"requested_at": requested}


@router.post("/notifications/test", dependencies=[AuthUser])
def test_notification(body: TestNotificationRequest, settings=Depends(settings_dep)):
    try:
        return {"message": send_test_notification(settings, body.channel)}
    except DeliveryError as exc:
        raise HTTPException(400 if exc.permanent else 502, str(exc))
