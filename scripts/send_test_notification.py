import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.core.config import get_settings
from app.notifications.dispatcher import send_test_notification
from app.notifications.errors import DeliveryError


def main():
    parser = argparse.ArgumentParser(description="Send a connectivity test to the RMS email list or Telegram group.")
    parser.add_argument("--channel", choices=("email", "telegram"), required=True)
    args = parser.parse_args()
    try:
        print(send_test_notification(get_settings(), args.channel))
    except DeliveryError as exc:
        raise SystemExit(f"Test failed: {exc}")


if __name__ == "__main__":
    main()
