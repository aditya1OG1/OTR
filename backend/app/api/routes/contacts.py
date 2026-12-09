from fastapi import APIRouter, Depends, HTTPException

from ...schemas.requests import ContactUpdate
from ...services import contacts as contact_service
from ...services import telegram_links
from ..deps import AuthUser, Exchange, ExchangePath, settings_dep, stores_dep

router = APIRouter(dependencies=[AuthUser])


@router.get("")
def list_contacts(exchange=Exchange, stores=Depends(stores_dep)):
    items = contact_service.list_contacts(stores, exchange)
    return {"total": len(items), "items": items}


@router.put("/{exchange}/{tm_id}/{user_id}")
def update_contact(tm_id: str, user_id: str, body: ContactUpdate, exchange=ExchangePath, stores=Depends(stores_dep)):
    try:
        return contact_service.update_contact(
            exchange, tm_id, user_id, body.email, body.email_enabled, body.user_name, body.tm_name, stores=stores
        )
    except contact_service.ContactError as exc:
        raise HTTPException(422, str(exc))


@router.delete("/{exchange}/{tm_id}/{user_id}")
def delete_contact(tm_id: str, user_id: str, exchange=ExchangePath, stores=Depends(stores_dep)):
    if not contact_service.delete_contact(exchange, tm_id, user_id, stores=stores):
        raise HTTPException(404, "Contact not found")
    return {"ok": True}


@router.post("/{exchange}/{tm_id}/{user_id}/telegram-code")
def create_telegram_code(tm_id: str, user_id: str, exchange=ExchangePath, settings=Depends(settings_dep),
                         stores=Depends(stores_dep)):
    try:
        code, expires_at = telegram_links.create_link_code(exchange, tm_id, user_id, settings=settings, stores=stores)
    except telegram_links.LinkError as exc:
        raise HTTPException(422, str(exc))
    return {"code": code, "expires_at": expires_at, "instruction": f"Trader sends /link {code} to the bot"}


@router.delete("/{exchange}/{tm_id}/{user_id}/telegram")
def unlink_telegram(tm_id: str, user_id: str, exchange=ExchangePath, stores=Depends(stores_dep)):
    if not telegram_links.unlink(exchange, tm_id, user_id, stores=stores):
        raise HTTPException(404, "Trader is not linked to Telegram")
    return {"ok": True}
