from .api.app import create_app
from .core.logging import configure_logging

configure_logging("api")
app = create_app()
