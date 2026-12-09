import logging
from logging.handlers import TimedRotatingFileHandler

from .config import get_settings

_configured = False


class RedactingFormatter(logging.Formatter):
    def __init__(self, fmt, secrets):
        super().__init__(fmt)
        self._secrets = secrets

    def format(self, record):
        text = super().format(record)
        for secret in self._secrets:
            text = text.replace(secret, "***")
        return text


def configure_logging(process_name):
    global _configured
    if _configured:
        return
    settings = get_settings()
    settings.log_dir.mkdir(parents=True, exist_ok=True)
    formatter = RedactingFormatter("%(asctime)s %(levelname)s [%(name)s] %(message)s", settings.secrets)

    file_handler = TimedRotatingFileHandler(
        settings.log_dir / f"{process_name}.log",
        when="midnight",
        backupCount=max(settings.retention_days, 7),
        encoding="utf-8",
        delay=True,
    )
    file_handler.setFormatter(formatter)
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)

    root = logging.getLogger()
    root.setLevel(getattr(logging, settings.log_level, logging.INFO))
    for handler in list(root.handlers):
        root.removeHandler(handler)
    root.addHandler(file_handler)
    root.addHandler(console_handler)
    for noisy in ("paramiko", "urllib3", "httpx", "multipart"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
    _configured = True
