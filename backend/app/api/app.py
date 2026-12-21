import logging
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, Request
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from ..core.config import FRONTEND_DIST, get_settings
from ..storage.filelock import LockTimeout
from ..storage.jsonstore import StorageError
from ..storage.migrations import migrate_exchange_keys
from ..storage.stores import ensure_directories, get_stores
from .deps import require_user
from .routes import alerts, auth, contacts, dashboard, peak, reports, system

log = logging.getLogger(__name__)

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _origin_allowed(request, allowed):
    origin = request.headers.get("origin")
    if not origin or origin == "null":
        return origin is None
    if origin in allowed:
        return True
    return urlparse(origin).netloc == request.headers.get("host")


def create_app():
    settings = get_settings()
    ensure_directories(settings)
    migrate_exchange_keys(get_stores())
    app = FastAPI(
        title="MCX Monitoring Utility API",
        version="2.0.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    @app.middleware("http")
    async def security_middleware(request: Request, call_next):
        if request.method in UNSAFE_METHODS and not _origin_allowed(request, settings.allowed_origins):
            return JSONResponse({"detail": "Cross-origin request rejected"}, status_code=403)
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "same-origin")
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    @app.exception_handler(StorageError)
    async def storage_error(_request, exc):
        log.error("Storage error: %s", exc)
        return JSONResponse({"detail": f"Storage error: {exc}"}, status_code=503)

    @app.exception_handler(LockTimeout)
    async def lock_timeout(_request, exc):
        log.warning("Lock timeout: %s", exc)
        return JSONResponse({"detail": "Server is busy processing a report. Please retry shortly."}, status_code=503)

    app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
    app.include_router(system.router, prefix="/api", tags=["System"])
    app.include_router(dashboard.router, prefix="/api", tags=["Dashboard"])
    app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])
    app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
    app.include_router(contacts.router, prefix="/api/contacts", tags=["Contacts"])
    app.include_router(peak.router, prefix="/api/peak", tags=["Peak margin"])

    if settings.enable_api_docs:
        @app.get("/openapi.json", include_in_schema=False)
        def openapi(_user: str = Depends(require_user)):
            return app.openapi()

        @app.get("/docs", include_in_schema=False)
        def docs(_user: str = Depends(require_user)):
            return get_swagger_ui_html(openapi_url="/openapi.json", title="OTR API docs")

    index = FRONTEND_DIST / "index.html"
    if (FRONTEND_DIST / "assets").exists():
        app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/", include_in_schema=False)
    def spa_index():
        if index.exists():
            return FileResponse(index, headers={"Cache-Control": "no-cache"})
        return HTMLResponse(
            "<h2>OTR API is running</h2>"
            "<p>The dashboard is not built. Run <code>npm run build</code> in <code>frontend</code>, "
            "or use the Vite dev server on port 5185.</p>"
        )

    return app
