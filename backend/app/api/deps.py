import hmac
from functools import lru_cache

from fastapi import Depends, HTTPException, Query, Request, status

from ..core.config import get_settings
from ..domain.exchanges import UnknownExchange, normalize_exchange
from ..core.security import LoginRateLimiter, SessionSigner, verify_password
from ..storage.stores import get_secret_key, get_stores

SESSION_COOKIE = "mcx_otr_session"


@lru_cache
def get_signer():
    return SessionSigner(get_secret_key())


@lru_cache
def get_rate_limiter():
    settings = get_settings()
    return LoginRateLimiter(settings.login_max_attempts, settings.login_window_minutes * 60)


def _auth_state():
    return get_stores().auth.read()


def session_version():
    return int(_auth_state().get("session_version") or 0)


def credentials_configured(settings):
    return bool(_auth_state().get("password_hash") or settings.dashboard_password_hash or settings.dashboard_password)


def check_password(settings, password):
    """The password set from the dashboard wins over DASHBOARD_PASSWORD(_HASH) in .env."""
    stored = _auth_state().get("password_hash")
    if stored:
        return verify_password(password, stored)
    if settings.dashboard_password_hash:
        return verify_password(password, settings.dashboard_password_hash)
    if settings.dashboard_password:
        return hmac.compare_digest(password.encode("utf-8"), settings.dashboard_password.encode("utf-8"))
    return False


def check_credentials(settings, username, password):
    user_ok = hmac.compare_digest(username.encode("utf-8"), settings.dashboard_username.encode("utf-8"))
    return check_password(settings, password) and user_ok


def _token_from_request(request):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        return token
    header = request.headers.get("authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return None


def current_user(request):
    username = get_signer().verify(_token_from_request(request), session_version())
    if username and username == get_settings().dashboard_username:
        return username
    return None


def require_user(request: Request):
    username = current_user(request)
    if not username:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    return username


def settings_dep():
    return get_settings()


def stores_dep():
    return get_stores()


def exchange_filter(exchange: str | None = Query(None, description="MCX, NSE, BSE, or ALL/empty for every exchange")):
    try:
        return normalize_exchange(exchange)
    except UnknownExchange as exc:
        raise HTTPException(422, str(exc))


def exchange_path(exchange: str):
    """An exchange in a URL path: required, never ALL."""
    code = exchange_filter(exchange)
    if code is None:
        raise HTTPException(422, "Choose one exchange: MCX, NSE or BSE")
    return code


AuthUser = Depends(require_user)
Exchange = Depends(exchange_filter)
ExchangePath = Depends(exchange_path)
