import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from ...schemas.requests import LoginRequest
from ..deps import (
    SESSION_COOKIE,
    check_credentials,
    credentials_configured,
    get_rate_limiter,
    get_signer,
    require_user,
    settings_dep,
)

router = APIRouter()
log = logging.getLogger(__name__)


def _client_key(request):
    return request.client.host if request.client else "unknown"


@router.post("/login")
def login(body: LoginRequest, request: Request, response: Response, settings=Depends(settings_dep)):
    if not credentials_configured(settings):
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Dashboard password is not configured on the server")
    limiter = get_rate_limiter()
    client = _client_key(request)
    wait = limiter.retry_after(client)
    if wait:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS,
                            f"Too many failed attempts. Try again in {wait} seconds.",
                            headers={"Retry-After": str(wait)})
    if not check_credentials(settings, body.username, body.password):
        limiter.record_failure(client)
        log.warning("Failed dashboard login from %s", client)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid username or password")
    limiter.reset(client)
    ttl = settings.session_hours * 3600
    token, expires = get_signer().create(settings.dashboard_username, ttl)
    response.set_cookie(
        SESSION_COOKIE, token, max_age=ttl, httponly=True, secure=settings.cookie_secure,
        samesite="strict", path="/",
    )
    log.info("Dashboard login for %s from %s", settings.dashboard_username, client)
    return {
        "username": settings.dashboard_username,
        "expires_at": datetime.fromtimestamp(expires, tz=timezone.utc).isoformat(timespec="seconds"),
    }


@router.post("/logout")
def logout(response: Response, settings=Depends(settings_dep)):
    response.delete_cookie(SESSION_COOKIE, path="/", httponly=True, secure=settings.cookie_secure, samesite="strict")
    return {"ok": True}


@router.get("/me")
def me(user: str = Depends(require_user)):
    return {"username": user}
