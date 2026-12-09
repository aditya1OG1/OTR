import ssl
from functools import lru_cache

import certifi

from .config import PROJECT_ROOT

EXTRA_CA_DIR = PROJECT_ROOT / "config" / "ca-certificates"


@lru_cache(maxsize=1)
def extra_ca_data():
    if not EXTRA_CA_DIR.is_dir():
        return ""
    return "\n".join(path.read_text(encoding="ascii") for path in sorted(EXTRA_CA_DIR.glob("*.pem")))


def create_ssl_context():
    context = ssl.create_default_context()
    context.load_verify_locations(cafile=certifi.where())
    extra = extra_ca_data()
    if extra:
        context.load_verify_locations(cadata=extra)
    return context
