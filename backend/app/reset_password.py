"""Forgot the dashboard password? Run on the server:  python -m app.reset_password

Removes the password set from the dashboard, so DASHBOARD_PASSWORD / DASHBOARD_PASSWORD_HASH in .env applies
again, and signs out every browser."""
from .storage.stores import get_stores


def main():
    with get_stores().auth.update() as data:
        had = bool(data.get("password_hash"))
        data["password_hash"] = None
        data["changed_at"] = None
        data["session_version"] = int(data.get("session_version") or 0) + 1
    print("Dashboard password reset: the .env password applies again. All sessions were signed out."
          if had else "No dashboard-set password was stored; the .env password already applies. All sessions were signed out.")


if __name__ == "__main__":
    main()
