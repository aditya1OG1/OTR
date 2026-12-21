import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from ...core.security import hash_password
from ...core.timeutil import iso_now
from ...schemas.requests import LoginRequest, PasswordChange
from ..deps import (
    SESSION_COOKIE,
    check_credentials,
    check_password,
    credentials_configured,
    get_rate_limiter,
    get_signer,
    require_user,
    session_version,
    settings_dep,
    stores_dep,
)

MIN_PASSWORD_LENGTH = 10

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
    expires = _start_session(response, settings)
    log.info("Dashboard login for %s from %s", settings.dashboard_username, client)
    return {"username": settings.dashboard_username, "expires_at": expires}


def _start_session(response, settings):
    ttl = settings.session_hours * 3600
    token, expires = get_signer().create(settings.dashboard_username, ttl, session_version())
    response.set_cookie(
        SESSION_COOKIE, token, max_age=ttl, httponly=True, secure=settings.cookie_secure,
        samesite="strict", path="/",
    )
    return datetime.fromtimestamp(expires, tz=timezone.utc).isoformat(timespec="seconds")


def _password_problem(settings, current, new):
    if len(new) < MIN_PASSWORD_LENGTH:
        return f"The new password must be at least {MIN_PASSWORD_LENGTH} characters"
    if new == current:
        return "The new password must be different from the current one"
    if new.strip().lower() == settings.dashboard_username.strip().lower():
        return "The new password cannot be the username"
    if not (any(c.isalpha() for c in new) and any(not c.isalpha() for c in new)):
        return "Use letters and at least one number or symbol"
    return None


@router.post("/password")
def change_password(body: PasswordChange, request: Request, response: Response,
                    user: str = Depends(require_user), settings=Depends(settings_dep), stores=Depends(stores_dep)):
    """Change the dashboard password. Every other signed-in browser is signed out; this one stays signed in."""
    limiter = get_rate_limiter()
    client = f"password:{_client_key(request)}"
    wait = limiter.retry_after(client)
    if wait:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS,
                            f"Too many failed attempts. Try again in {wait} seconds.",
                            headers={"Retry-After": str(wait)})
    if not check_password(settings, body.current_password):
        limiter.record_failure(client)
        log.warning("Failed password change for %s from %s", user, _client_key(request))
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The current password is not correct")
    limiter.reset(client)
    problem = _password_problem(settings, body.current_password, body.new_password)
    if problem:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, problem)
    with stores.auth.update() as data:
        data["password_hash"] = hash_password(body.new_password)
        data["changed_at"] = iso_now()
        data["session_version"] = int(data.get("session_version") or 0) + 1
    log.info("Dashboard password changed by %s from %s; other sessions signed out", user, _client_key(request))
    return {"ok": True, "changed_at": stores.auth.read()["changed_at"], "expires_at": _start_session(response, settings)}


@router.post("/logout")
def logout(response: Response, settings=Depends(settings_dep)):
    response.delete_cookie(SESSION_COOKIE, path="/", httponly=True, secure=settings.cookie_secure, samesite="strict")
    return {"ok": True}


@router.get("/me")
def me(user: str = Depends(require_user)):
    return {"username": user}
