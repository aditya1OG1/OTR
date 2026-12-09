import json
import urllib.error
import urllib.request

from ..core.tls import create_ssl_context
from .errors import DeliveryError

PERMANENT_HTTP_CODES = (400, 401, 403, 404)


class TelegramClient:
    def __init__(self, token):
        self._token = token
        self._context = create_ssl_context()

    def call(self, method, payload=None, timeout=30):
        if not self._token:
            raise DeliveryError("TELEGRAM_BOT_TOKEN is not configured", permanent=True)
        request = urllib.request.Request(
            f"https://api.telegram.org/bot{self._token}/{method}",
            data=json.dumps(payload or {}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout, context=self._context) as response:
                result = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            try:
                body = json.loads(exc.read().decode("utf-8", errors="replace"))
            except ValueError:
                body = {}
            description = body.get("description") or exc.reason
            retry_after = (body.get("parameters") or {}).get("retry_after")
            raise DeliveryError(
                f"Telegram {method} failed ({exc.code}): {description}",
                permanent=exc.code in PERMANENT_HTTP_CODES,
                retry_after=retry_after,
            ) from None
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            reason = getattr(exc, "reason", exc)
            raise DeliveryError(f"Telegram {method} network error: {reason}") from None
        except ValueError:
            raise DeliveryError(f"Telegram {method} returned invalid JSON") from None
        if not result.get("ok"):
            raise DeliveryError(f"Telegram {method} failed: {result.get('description', 'unknown error')}")
        return result.get("result")

    def send_message(self, chat_id, text):
        return self.call("sendMessage", {
            "chat_id": str(chat_id),
            "text": text,
            "disable_web_page_preview": True,
        }, timeout=20)
