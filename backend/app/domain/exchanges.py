MCX = "MCX"
NSE = "NSE"
BSE = "BSE"
EXCHANGES = (MCX, NSE, BSE)
ALL = "ALL"
DEFAULT_EXCHANGE = MCX


class UnknownExchange(ValueError):
    pass


def normalize_exchange(value):
    """Return an exchange code, or None for 'all exchanges'."""
    text = str(value or "").strip().upper()
    if not text or text == ALL:
        return None
    if text not in EXCHANGES:
        raise UnknownExchange(f"Unknown exchange {value!r}; use one of {', '.join(EXCHANGES)} or ALL")
    return text


def exchange_of(item):
    return (item or {}).get("exchange") or DEFAULT_EXCHANGE


def matches_exchange(item, exchange):
    return exchange is None or exchange_of(item) == exchange
