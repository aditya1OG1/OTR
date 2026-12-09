from dataclasses import dataclass

from .exchanges import DEFAULT_EXCHANGE

NORMAL = "NORMAL"
CAUTION = "CAUTION"
WARNING = "WARNING"
CRITICAL = "CRITICAL"
COOLING_OFF = "COOLING_OFF"
STATUSES = (NORMAL, CAUTION, WARNING, CRITICAL, COOLING_OFF)
STATUS_RANK = {status: rank for rank, status in enumerate(STATUSES)}


@dataclass(frozen=True)
class Thresholds:
    caution_min: float = 40
    warning_min: float = 50
    critical_gt: float = 250
    cooling_off_min: float = 500
    critical_inclusive: bool = False  # True: CRITICAL starts at critical_gt itself (NSE), not above it (MCX)

    def as_dict(self):
        return {
            "caution_min": self.caution_min,
            "warning_min": self.warning_min,
            "critical_gt": self.critical_gt,
            "cooling_off_min": self.cooling_off_min,
            "critical_inclusive": self.critical_inclusive,
        }


DEFAULT_THRESHOLDS = Thresholds()


def thresholds_from(settings, exchange=DEFAULT_EXCHANGE):
    values = settings.otr_thresholds.get(exchange) or settings.otr_thresholds[DEFAULT_EXCHANGE]
    return Thresholds(**values)


def trader_key(exchange, tm_id, user_id):
    return f"{str(exchange).strip().upper()}|{str(tm_id).strip()}|{str(user_id).strip()}"


def split_key(key):
    """(exchange, tm_id, user_id) from a trader key; old two-part keys are MCX."""
    parts = str(key).split("|")
    if len(parts) == 2:
        return (DEFAULT_EXCHANGE, parts[0], parts[1])
    exchange, tm_id, user_id = str(key).split("|", 2)
    return (exchange, tm_id, user_id)


def classify_otr(otr, thresholds=DEFAULT_THRESHOLDS):
    if otr >= thresholds.cooling_off_min:
        return COOLING_OFF
    if otr > thresholds.critical_gt or (thresholds.critical_inclusive and otr >= thresholds.critical_gt):
        return CRITICAL
    if otr >= thresholds.warning_min:
        return WARNING
    if otr >= thresholds.caution_min:
        return CAUTION
    return NORMAL
