import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

from ..domain.exchanges import EXCHANGES

PROJECT_ROOT = Path(__file__).resolve().parents[3]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


class ConfigError(ValueError):
    pass


def _str(name, default=""):
    return os.getenv(name, default).strip()


def _int(name, default):
    raw = _str(name, str(default))
    try:
        return int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be an integer, got {raw!r}") from exc


def _float(name, default):
    raw = _str(name, str(default))
    try:
        return float(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a number, got {raw!r}") from exc


def _bool(name, default=False):
    raw = _str(name, "true" if default else "false").lower()
    return raw in ("1", "true", "yes", "on")


def _list(name, default=""):
    raw = _str(name, default).replace(";", ",")
    return tuple(item.strip() for item in raw.split(",") if item.strip())


def _path(name, default):
    raw = _str(name, default)
    if not raw:
        return None
    path = Path(raw).expanduser()
    return path.resolve() if path.is_absolute() else (PROJECT_ROOT / path).resolve()


@dataclass(frozen=True)
class Settings:
    app_host: str
    app_port: int
    log_level: str
    enable_api_docs: bool
    allowed_origins: tuple

    dashboard_username: str
    dashboard_password: str
    dashboard_password_hash: str
    auth_secret_key: str
    session_hours: int
    cookie_secure: bool
    login_max_attempts: int
    login_window_minutes: int

    transfer_protocol: str
    sftp_host: str
    sftp_port: int
    sftp_username: str
    sftp_password: str
    sftp_private_key_path: Path | None
    sftp_private_key_passphrase: str
    sftp_known_hosts_path: Path | None
    sftp_remote_dir: str
    sftp_file_glob: str
    sftp_date_folder_format: str
    sftp_date_folder_lookback_days: int
    sftp_poll_seconds: int
    sftp_stable_wait_seconds: int
    sftp_timeout_seconds: int

    data_dir: Path
    log_dir: Path
    retention_days: int
    alert_history_limit: int
    max_upload_mb: int

    otr_caution_min: float
    otr_warning_min: float
    otr_critical_gt: float
    otr_cooling_off_min: float
    otr_thresholds: dict
    inbox_poll_seconds: int
    watch_folders: tuple
    watch_patterns: tuple
    watch_max_age_days: int

    email_enabled: bool
    email_trader_enabled: bool
    email_rms_enabled: bool
    smtp_host: str
    smtp_port: int
    smtp_username: str
    smtp_password: str
    smtp_security: str
    smtp_timeout_seconds: int
    email_from: str
    email_rms_recipients: tuple

    telegram_enabled: bool
    telegram_trader_enabled: bool
    telegram_rms_enabled: bool
    telegram_bot_token: str
    telegram_rms_chat_id: str
    telegram_poll_timeout: int
    telegram_link_code_hours: int

    notify_max_attempts: int
    notify_poll_seconds: int

    peak_enabled: bool
    peak_remote_dir: str
    peak_date_folder_format: str
    peak_lookback_days: int
    peak_file_glob: str
    peak_penalty_file_glob: str
    peak_alert_min_shortfall: float
    peak_alert_min_percent: float
    peak_alert_rise_percent: float
    peak_history_days: int

    @property
    def incoming_dir(self):
        return self.data_dir / "incoming"

    @property
    def processed_dir(self):
        return self.data_dir / "processed"

    @property
    def rejected_dir(self):
        return self.data_dir / "rejected"

    @property
    def latest_dir(self):
        return self.data_dir / "latest"

    @property
    def inbox_dir(self):
        return self.data_dir / "inbox"

    @property
    def state_dir(self):
        return self.data_dir / "state"

    @property
    def sftp_configured(self):
        has_auth = bool(self.sftp_password and self.sftp_password != "CHANGE_ME") or bool(self.sftp_private_key_path)
        placeholder_dir = "YOUR" in self.sftp_remote_dir.upper()
        return bool(self.sftp_host and self.sftp_username and has_auth and not placeholder_dir)

    @property
    def email_configured(self):
        return bool(self.smtp_host and self.email_from)

    @property
    def telegram_configured(self):
        return bool(self.telegram_bot_token)

    @property
    def secrets(self):
        values = (
            self.dashboard_password,
            self.auth_secret_key,
            self.sftp_password,
            self.sftp_private_key_passphrase,
            self.smtp_password,
            self.telegram_bot_token,
        )
        return tuple(v for v in values if v and len(v) >= 4)


def _build():
    env_file = os.getenv("MCX_OTR_ENV_FILE", str(PROJECT_ROOT / ".env"))
    load_dotenv(env_file, override=False)
    settings = Settings(
        app_host=_str("APP_HOST", "127.0.0.1"),
        app_port=_int("APP_PORT", 8185),
        log_level=_str("LOG_LEVEL", "INFO").upper(),
        enable_api_docs=_bool("ENABLE_API_DOCS", True),
        allowed_origins=_list("ALLOWED_ORIGINS", "http://127.0.0.1:5185,http://localhost:5185"),
        dashboard_username=_str("DASHBOARD_USERNAME", "otradmin"),
        dashboard_password=_str("DASHBOARD_PASSWORD"),
        dashboard_password_hash=_str("DASHBOARD_PASSWORD_HASH"),
        auth_secret_key=_str("AUTH_SECRET_KEY"),
        session_hours=_int("SESSION_HOURS", 12),
        cookie_secure=_bool("COOKIE_SECURE", False),
        login_max_attempts=_int("LOGIN_MAX_ATTEMPTS", 5),
        login_window_minutes=_int("LOGIN_WINDOW_MINUTES", 15),
        transfer_protocol=_str("TRANSFER_PROTOCOL", "sftp").lower(),
        sftp_host=_str("SFTP_HOST", "sftp.mcxindia.com"),
        sftp_port=_int("SFTP_PORT", 990 if _str("TRANSFER_PROTOCOL", "sftp").lower() == "ftps" else 22),
        sftp_username=_str("SFTP_USERNAME"),
        sftp_password=_str("SFTP_PASSWORD"),
        sftp_private_key_path=_path("SFTP_PRIVATE_KEY_PATH", ""),
        sftp_private_key_passphrase=_str("SFTP_PRIVATE_KEY_PASSPHRASE"),
        sftp_known_hosts_path=_path("SFTP_KNOWN_HOSTS_PATH", ""),
        sftp_remote_dir=_str("SFTP_REMOTE_DIR", "/"),
        sftp_file_glob=_str("SFTP_FILE_GLOB", "USER_REPORT_*.txt"),
        sftp_date_folder_format=_str("SFTP_DATE_FOLDER_FORMAT"),
        sftp_date_folder_lookback_days=_int("SFTP_DATE_FOLDER_LOOKBACK_DAYS", 1),
        sftp_poll_seconds=_int("SFTP_POLL_SECONDS", 300),
        sftp_stable_wait_seconds=_int("SFTP_STABLE_WAIT_SECONDS", 15),
        sftp_timeout_seconds=_int("SFTP_TIMEOUT_SECONDS", 30),
        data_dir=_path("DATA_DIR", "./storage"),
        log_dir=_path("LOG_DIR", "./logs"),
        retention_days=_int("RETENTION_DAYS", 7),
        alert_history_limit=_int("ALERT_HISTORY_LIMIT", 5000),
        max_upload_mb=_int("MAX_UPLOAD_MB", 20),
        otr_caution_min=_float("OTR_CAUTION_MIN", 40),
        otr_warning_min=_float("OTR_WARNING_MIN", 50),
        otr_critical_gt=_float("OTR_CRITICAL_GT", 250),
        otr_cooling_off_min=_float("OTR_COOLING_OFF_MIN", 500),
        otr_thresholds=_exchange_thresholds(),
        inbox_poll_seconds=_int("INBOX_POLL_SECONDS", 30),
        watch_folders=tuple(Path(f).expanduser() for f in _list("WATCH_FOLDERS")),
        watch_patterns=_list("WATCH_PATTERNS", "FAO_ORDER_TO_TRADE_RATIO_*.csv"),
        watch_max_age_days=_int("WATCH_MAX_AGE_DAYS", 2),
        email_enabled=_bool("EMAIL_ENABLED", False),
        email_trader_enabled=_bool("EMAIL_TRADER_ENABLED", True),
        email_rms_enabled=_bool("EMAIL_RMS_ENABLED", True),
        smtp_host=_str("SMTP_HOST"),
        smtp_port=_int("SMTP_PORT", 587),
        smtp_username=_str("SMTP_USERNAME"),
        smtp_password=_str("SMTP_PASSWORD"),
        smtp_security=_str("SMTP_SECURITY", "starttls").lower(),
        smtp_timeout_seconds=_int("SMTP_TIMEOUT_SECONDS", 30),
        email_from=_str("EMAIL_FROM"),
        email_rms_recipients=_list("EMAIL_RMS_RECIPIENTS"),
        telegram_enabled=_bool("TELEGRAM_ENABLED", False),
        telegram_trader_enabled=_bool("TELEGRAM_TRADER_ENABLED", True),
        telegram_rms_enabled=_bool("TELEGRAM_RMS_ENABLED", True),
        telegram_bot_token=_str("TELEGRAM_BOT_TOKEN"),
        telegram_rms_chat_id=_str("TELEGRAM_RMS_CHAT_ID"),
        telegram_poll_timeout=_int("TELEGRAM_POLL_TIMEOUT", 25),
        telegram_link_code_hours=_int("TELEGRAM_LINK_CODE_HOURS", 24),
        notify_max_attempts=_int("NOTIFY_MAX_ATTEMPTS", 8),
        notify_poll_seconds=_int("NOTIFY_POLL_SECONDS", 5),
        peak_enabled=_bool("PEAK_MARGIN_ENABLED", True),
        peak_remote_dir=_str("PEAK_MARGIN_REMOTE_DIR", "/"),
        peak_date_folder_format=_str("PEAK_MARGIN_DATE_FOLDER_FORMAT", "%d-%m-%Y"),
        peak_lookback_days=_int("PEAK_MARGIN_LOOKBACK_DAYS", 1),
        peak_file_glob=_str("PEAK_MARGIN_FILE_GLOB", "MCX_PeakMargin*.csv"),
        peak_penalty_file_glob=_str("PEAK_PENALTY_FILE_GLOB", "Penalty_MCXCCL_*.csv"),
        peak_alert_min_shortfall=_float("PEAK_ALERT_MIN_SHORTFALL", 10000),
        peak_alert_min_percent=_float("PEAK_ALERT_MIN_PERCENT", 0),
        peak_alert_rise_percent=_float("PEAK_ALERT_RISE_PERCENT", 25),
        peak_history_days=_int("PEAK_HISTORY_DAYS", 60),
    )
    _validate(settings)
    return settings


THRESHOLD_FIELDS = (
    ("caution_min", "CAUTION_MIN", 40),
    ("warning_min", "WARNING_MIN", 50),
    ("critical_gt", "CRITICAL_GT", 250),
    ("cooling_off_min", "COOLING_OFF_MIN", 500),
)


# NSE levels follow NSE/SURV/45016: charges from 50, 10 paise from 250, cooling-off counting from 2000.
EXCHANGE_DEFAULTS = {
    "NSE": {"caution_min": 40, "warning_min": 50, "critical_gt": 250, "cooling_off_min": 2000, "critical_inclusive": True},
}


def _exchange_thresholds():
    """OTR_<EXCHANGE>_<LEVEL> sets an exchange's level. MCX and BSE fall back to OTR_<LEVEL>; NSE falls back to
    its own defaults above, because the shared OTR_<LEVEL> values describe MCX."""
    result = {}
    for exchange in EXCHANGES:
        own = EXCHANGE_DEFAULTS.get(exchange)
        values = {}
        for field, suffix, default in THRESHOLD_FIELDS:
            fallback = own[field] if own else _float(f"OTR_{suffix}", default)
            values[field] = _float(f"OTR_{exchange}_{suffix}", fallback)
        values["critical_inclusive"] = bool(own and own.get("critical_inclusive"))
        result[exchange] = values
    return result


def _validate(s):
    for exchange, t in s.otr_thresholds.items():
        if not 0 < t["caution_min"] < t["warning_min"] < t["critical_gt"] < t["cooling_off_min"]:
            raise ConfigError(
                f"{exchange} OTR thresholds require 0 < CAUTION_MIN < WARNING_MIN < CRITICAL_GT < COOLING_OFF_MIN"
            )
    if s.inbox_poll_seconds < 5:
        raise ConfigError("INBOX_POLL_SECONDS must be at least 5")
    if s.transfer_protocol not in ("sftp", "ftps"):
        raise ConfigError("TRANSFER_PROTOCOL must be sftp or ftps")
    if s.sftp_poll_seconds < 30:
        raise ConfigError("SFTP_POLL_SECONDS must be at least 30")
    if s.retention_days < 1:
        raise ConfigError("RETENTION_DAYS must be at least 1")
    if s.smtp_security not in ("starttls", "ssl", "none"):
        raise ConfigError("SMTP_SECURITY must be starttls, ssl or none")
    if s.notify_max_attempts < 1:
        raise ConfigError("NOTIFY_MAX_ATTEMPTS must be at least 1")
    if s.peak_alert_min_shortfall < 0 or s.peak_alert_min_percent < 0 or s.peak_alert_rise_percent < 0:
        raise ConfigError("PEAK_ALERT_* values cannot be negative")
    if s.peak_history_days < 7:
        raise ConfigError("PEAK_HISTORY_DAYS must be at least 7")


@lru_cache
def get_settings():
    return _build()
