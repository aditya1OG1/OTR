import logging
import os
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from ...domain.exchanges import DEFAULT_EXCHANGE, matches_exchange
from ...services.report_processor import REJECTED, ReportProcessor, find_latest_report, safe_file_name
from ...services.system_status import fetch_status
from ..deps import AuthUser, Exchange, settings_dep, stores_dep

router = APIRouter(dependencies=[AuthUser])
log = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = (".txt", ".csv", ".psv", ".dat", "")


def stored_path(settings, report):
    stored = report.get("stored_as")
    if not stored or stored != os.path.basename(stored):
        return None
    folder = settings.rejected_dir if report.get("status") == REJECTED else settings.processed_dir
    path = folder / stored
    return path if path.is_file() else None


@router.get("")
def list_reports(limit: int = 100, exchange=Exchange, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    reports = [r for r in stores.reports.read()["reports"]
               if exchange is None or (r.get("exchange") and matches_exchange(r, exchange))]
    items = [{**r, "available": stored_path(settings, r) is not None} for r in reports[: max(1, min(limit, 1000))]]
    return {"total": len(reports), "items": items, "fetch": fetch_status(settings, stores)}


@router.get("/latest/download")
def download_latest(exchange=Exchange, settings=Depends(settings_dep)):
    exchange = exchange or DEFAULT_EXCHANGE
    path = find_latest_report(settings.latest_dir, exchange)
    if path is None:
        raise HTTPException(404, f"No validated {exchange} report available yet")
    return FileResponse(path, filename=path.name, media_type="text/plain")


@router.get("/{report_id}/download")
def download_report(report_id: str, settings=Depends(settings_dep), stores=Depends(stores_dep)):
    report = next((r for r in stores.reports.read()["reports"] if r.get("id") == report_id), None)
    if report is None:
        raise HTTPException(404, "Report not found")
    path = stored_path(settings, report)
    if path is None:
        raise HTTPException(404, f"File is no longer stored (kept for {settings.retention_days} days)")
    return FileResponse(path, filename=safe_file_name(report.get("file_name") or path.name), media_type="text/plain")


def save_upload(file, settings, allowed_message):
    """Stream an uploaded file into the incoming folder; returns (path, safe name)."""
    name = safe_file_name(file.filename or "report.txt")
    if os.path.splitext(name)[1].lower() not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, allowed_message)
    limit = settings.max_upload_mb * 1024 * 1024
    settings.incoming_dir.mkdir(parents=True, exist_ok=True)
    target = settings.incoming_dir / f"upload_{datetime.now():%Y%m%d_%H%M%S_%f}_{name}"
    partial = target.with_name(target.name + ".part")
    written = 0
    try:
        with partial.open("wb") as handle:
            while chunk := file.file.read(1024 * 1024):
                written += len(chunk)
                if written > limit:
                    raise HTTPException(413, f"File exceeds {settings.max_upload_mb} MB")
                handle.write(chunk)
        if written == 0:
            raise HTTPException(400, "Uploaded file is empty")
        os.replace(partial, target)
    finally:
        if partial.exists():
            partial.unlink()
    return target, name


@router.post("/upload")
def upload_report(file: UploadFile = File(...), settings=Depends(settings_dep), stores=Depends(stores_dep)):
    target, name = save_upload(file, settings, "Upload an MCX or NSE OTR report (.txt, .csv, .psv or .dat)")
    result = ReportProcessor(settings, stores).process(target, name, source="upload")
    log.info("Manual upload %s: %s", name, result["status"])
    return result
