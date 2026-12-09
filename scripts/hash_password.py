import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.core.security import hash_password


def main():
    password = getpass.getpass("New dashboard password: ")
    if len(password) < 10:
        raise SystemExit("Use at least 10 characters.")
    if password != getpass.getpass("Repeat password: "):
        raise SystemExit("Passwords do not match.")
    print("\nAdd this line to .env and remove DASHBOARD_PASSWORD:\n")
    print(f"DASHBOARD_PASSWORD_HASH={hash_password(password)}")


if __name__ == "__main__":
    main()
