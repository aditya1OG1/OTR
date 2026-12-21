import base64
import hashlib
import hmac
import json
import secrets
import threading
import time

PBKDF2_ITERATIONS = 390000


def hash_password(password, iterations=PBKDF2_ITERATIONS):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${digest.hex()}"


def verify_password(password, encoded):
    try:
        algorithm, iterations, salt, expected = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), int(iterations))
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest.hex(), expected)


def _b64encode(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


class SessionSigner:
    def __init__(self, secret_key):
        self._key = secret_key.encode("utf-8") if isinstance(secret_key, str) else secret_key

    def _sign(self, payload):
        return _b64encode(hmac.new(self._key, payload.encode("ascii"), hashlib.sha256).digest())

    def create(self, username, ttl_seconds, version=0):
        expires = int(time.time()) + int(ttl_seconds)
        body = {"u": username, "e": expires, "v": int(version), "n": secrets.token_hex(8)}
        payload = _b64encode(json.dumps(body, separators=(",", ":")).encode("utf-8"))
        return f"{payload}.{self._sign(payload)}", expires

    def verify(self, token, version=0):
        """Username of a valid, unexpired token issued for the current session version."""
        if not token or token.count(".") != 1:
            return None
        payload, signature = token.split(".")
        if not hmac.compare_digest(signature, self._sign(payload)):
            return None
        try:
            body = json.loads(_b64decode(payload))
        except (ValueError, TypeError):
            return None
        if int(body.get("e", 0)) < time.time() or int(body.get("v", 0)) != int(version):
            return None
        return body.get("u")


class LoginRateLimiter:
    def __init__(self, max_attempts, window_seconds):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._failures = {}
        self._lock = threading.Lock()

    def _recent(self, key, now):
        return [t for t in self._failures.get(key, []) if now - t < self.window_seconds]

    def retry_after(self, key):
        now = time.monotonic()
        with self._lock:
            recent = self._recent(key, now)
            self._failures[key] = recent
            if len(recent) < self.max_attempts:
                return 0
            return int(self.window_seconds - (now - recent[0])) + 1

    def record_failure(self, key):
        now = time.monotonic()
        with self._lock:
            recent = self._recent(key, now)
            recent.append(now)
            self._failures[key] = recent

    def reset(self, key):
        with self._lock:
            self._failures.pop(key, None)
