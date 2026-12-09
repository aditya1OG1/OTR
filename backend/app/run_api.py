import sys

import uvicorn

from .core.config import get_settings
from .core.logging import configure_logging


def run():
    configure_logging("api")
    settings = get_settings()
    uvicorn.run(
        "app.main:app",
        host=settings.app_host,
        port=settings.app_port,
        log_config=None,
        proxy_headers=False,
        access_log=True,
    )
    return 0


if __name__ == "__main__":
    sys.exit(run())
