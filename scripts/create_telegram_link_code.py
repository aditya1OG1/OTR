import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.services.telegram_links import LinkError, create_link_code


def main():
    parser = argparse.ArgumentParser(description="Create a one-time Telegram link code for a verified trader.")
    parser.add_argument("--exchange", default="MCX", choices=("MCX", "NSE", "BSE"))
    parser.add_argument("--tm-id", required=True)
    parser.add_argument("--user-id", required=True)
    args = parser.parse_args()
    try:
        code, expires_at = create_link_code(args.exchange, args.tm_id, args.user_id)
    except LinkError as exc:
        raise SystemExit(str(exc))
    print("\nShare privately with the verified trader:")
    print(f"  Code: {code}")
    print(f"  Expires (UTC): {expires_at}")
    print(f"  Trader sends to the bot: /link {code}")


if __name__ == "__main__":
    main()
