import logging

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse

from ...domain.peak_alerts import KEY_PREFIX
from ...domain.peak_margin import PeakFileError, parse_peak_file, parse_penalty_file
from ...schemas.requests import ContactUpdate
from ...services import contacts as contact_service
from ...services import peak_queries, telegram_links
from ...services.peak_processor import PeakMarginProcessor
from ...services.report_processor import safe_file_name
from ..deps import AuthUser, settings_dep, stores_dep
from .reports import save_upload, stored_path

router = APIRouter(dependencies=[AuthUser])
log = logging.getLogger(__name__)

DAY = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$")


@router.get("")
def overview(day: str | None = DAY, snapshot: int | None = Query(None, ge=0),
             settings=Depends(settings_dep), stores=Depends(stores_dep)):
    return peak_queries.overview(settings, stores, day, snapshot)


@router.get("/clients/{client}")
def client_detail(client: str, day: str | None = DAY, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    detail = peak_queries.client_detail(settings, stores, client, day)
    if detail is None:
        raise HTTPException(404, "Client not found in peak margin files")
    return detail


@router.get("/penalties")
def penalties(stores=Depends(stores_dep)):
    return peak_queries.penalties(stores)


@router.get("/files")
def files(limit: int = 200, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    reports = stores.peak_reports.read()["reports"]
    items = [{**r, "available": stored_path(settings, r) is not None} for r in reports[: max(1, min(limit, 1000))]]
    return {"total": len(reports), "items": items, "fetch": peak_queries.fetch_status(settings, stores)}


def _file(settings, stores, file_id):
    report = next((r for r in stores.peak_reports.read()["reports"] if r.get("id") == file_id), None)
    if report is None:
        raise HTTPException(404, "File not found")
    path = stored_path(settings, report)
    if path is None:
        raise HTTPException(404, f"File is no longer stored (kept for {settings.retention_days} days)")
    return report, path


@router.get("/files/{file_id}/rows")
def file_rows(file_id: str, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    """The whole file, parsed: every client row of a snapshot, or every row of a penalty file."""
    report, path = _file(settings, stores, file_id)
    contacts = stores.contacts.read()["contacts"]
    try:
        if report.get("kind") == "penalty":
            rows = parse_penalty_file(path)
            meta = {}
        else:
            snap = parse_peak_file(path, report.get("file_name"))
            rows = snap.rows
            meta = {"trade_date": snap.trade_date, "time": snap.time, "number": snap.number, "tm_id": snap.tm_id, "cm_id": snap.cm_id}
    except PeakFileError as exc:
        raise HTTPException(422, f"File cannot be read: {exc}")
    tm_id = meta.get("tm_id")
    for row in rows:
        contact = contacts.get(f"{KEY_PREFIX}|{row.get('tm_id') or tm_id}|{row.get('client')}") or {}
        row["name"] = contact.get("user_name")
    return {"file": report, "kind": report.get("kind"), **meta, "rows": rows}


@router.get("/files/{file_id}/download")
def download(file_id: str, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    report, path = _file(settings, stores, file_id)
    return FileResponse(path, filename=safe_file_name(report.get("file_name") or path.name), media_type="text/csv")


@router.post("/upload")
def upload(file: UploadFile = File(...), settings=Depends(settings_dep), stores=Depends(stores_dep)):
    """Manual upload: updates the figures but sends no alerts."""
    target, name = save_upload(file, settings, "Upload an MCX peak margin or penalty file (.csv)")
    result = PeakMarginProcessor(settings, stores).process(target, name, source="upload", notify=False)
    log.info("Manual peak margin upload %s: %s", name, result["status"])
    return result


@router.get("/contacts")
def list_contacts(stores=Depends(stores_dep)):
    items = peak_queries.list_contacts(stores)
    return {"total": len(items), "items": items}


@router.put("/contacts/{tm_id}/{client}")
def update_contact(tm_id: str, client: str, body: ContactUpdate, stores=Depends(stores_dep)):
    try:
        return contact_service.update_contact(KEY_PREFIX, tm_id, client, body.email, body.email_enabled,
                                              body.user_name, stores=stores)
    except contact_service.ContactError as exc:
        raise HTTPException(422, str(exc))


@router.post("/contacts/{tm_id}/{client}/telegram-code")
def telegram_code(tm_id: str, client: str, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    try:
        code, expires_at = telegram_links.create_link_code(KEY_PREFIX, tm_id, client, settings=settings, stores=stores)
    except telegram_links.LinkError as exc:
        raise HTTPException(422, str(exc))
    return {"code": code, "expires_at": expires_at}


@router.delete("/contacts/{tm_id}/{client}/telegram")
def unlink_telegram(tm_id: str, client: str, stores=Depends(stores_dep)):
    if not telegram_links.unlink(KEY_PREFIX, tm_id, client, stores=stores):
        raise HTTPException(404, "Client is not linked to Telegram")
    return {"ok": True}
