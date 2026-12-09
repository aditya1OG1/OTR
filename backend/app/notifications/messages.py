from ..domain.exchanges import MCX, NSE, exchange_of

TITLES = {
    "CAUTION": ("🔔", "OTR CAUTION"),
    "WARNING": ("⚠️", "OTR WARNING"),
    "CRITICAL": ("🚨", "OTR CRITICAL"),
    "COOLING_OFF": ("⛔", "OTR COOLING-OFF RISK"),
    "RISING": ("📈", "OTR RISING"),
    "STILL_HIGH": ("📉", "OTR STILL HIGH"),
    "DOWNGRADE": ("🟡", "OTR DOWNGRADE"),
    "RECOVERY": ("✅", "OTR RECOVERY"),
}

ADVICE = {
    "RISING": "OTR is still increasing since the last report. Reduce order modifications and cancellations now.",
    "STILL_HIGH": (
        "OTR has come down since the last report but is still in a chargeable range. "
        "Keep reducing order modifications and cancellations to bring it below 50."
    ),
    "CAUTION": "OTR is close to the warning level. Reduce order modifications and cancellations now to bring it down.",
    "COOLING_OFF": "OTR is in the highest range. Reduce order activity immediately.",
}

EXCHANGE_ADVICE = {
    (MCX, "COOLING_OFF"): (
        "OTR is in the cooling-off range. If the member's daily algo OTR stays at this level with 10,000+ orders, "
        "MCX blocks new orders for the first 15 minutes of the next trading day. Reduce order activity immediately."
    ),
    (NSE, "COOLING_OFF"): (
        "OTR is 2000 or more. If the member's daily OTR is 2000+ on 3 days within 30 trading days, NSE blocks new "
        "orders for the first 15 minutes of the next trading day. Reduce order activity immediately."
    ),
}


def _title(alert, emoji=True):
    icon, text = TITLES.get(alert.get("event_type"), ("ℹ️", "OTR ALERT"))
    if alert.get("event_type") == "STILL_HIGH" and alert.get("status"):
        text = f"OTR REDUCED BUT STILL {_status(alert['status'])}"
    text = f"{exchange_of(alert)} {text}"
    return f"{icon} {text}" if emoji else text


def _otr(alert):
    value = alert.get("otr")
    return f"{value:.2f}" if isinstance(value, (int, float)) else "N/A"


def _status(value):
    return value.replace("_", "-") if isinstance(value, str) else value


def _count(value):
    return f"{value:,}" if isinstance(value, (int, float)) else ("N/A" if value is None else str(value))


def _with_previous(current, previous):
    if current is None:
        return "N/A"
    if isinstance(previous, (int, float)) and previous != current:
        return f"{_count(current)} (was {_count(previous)})"
    return _count(current)


def _orders(alert):
    total = _with_previous(alert.get("total_requests"), alert.get("previous_total_requests"))
    parts = [(label, alert.get(key)) for label, key in (("Entry", "total_entry"), ("Modify", "total_modify"), ("Cancelled", "cancelled"))]
    if all(value is None for _, value in parts):
        return total
    return f"{total}\n  Entry {_count(parts[0][1])} · Modify {_count(parts[1][1])} · Cancelled {_count(parts[2][1])}"


CHARGE_STATUSES = ("WARNING", "CRITICAL", "COOLING_OFF")


def _rupees(value):
    return f"₹{value:,.2f}"


def _charge(alert):
    charge = alert.get("charge")
    if not charge or alert.get("status") not in CHARGE_STATUSES:
        return None
    lines = ["Est. OTR Charge (indicative, member-level):"]
    if not charge.get("chargeable"):
        lines[0] += " Nil"
        if charge.get("reason"):
            lines.append(f"  {charge['reason']}")
        return "\n".join(lines)
    lines[0] += f" ≈ {_rupees(charge['low'])}"
    lines.append(f"  Member OTR {charge['member_otr']:.2f} on {_count(charge.get('member_orders_for_otr'))} orders · {charge.get('band')}")
    if charge.get("share") is not None and charge["share"] < 0.9995:
        lines.append(f"  This user's share ({charge['share'] * 100:.1f}%): ≈ {_rupees(charge['share_low'])}")
    lines.extend(_history_lines(charge))
    if charge.get("cooling_off"):
        lines.append("  Cooling-off risk: 15-minute order block at next trading day open")
    if charge.get("suspension_risk"):
        lines.append("  Repeat-penalty risk: proprietary trading suspended for the first hour of next trading day")
    lines.append(f"  Estimate only; the {exchange_of(alert)} bill is final.")
    return "\n".join(lines)


def _history_lines(charge):
    history = charge.get("history")
    if not history:
        return []
    window = history["window_days"]
    return [f"  Member OTR 2000+ days in last {window} trading days: {history['cooling_off_days']} of 3"
            f" · charged days: {history['penalised_days']} of 10"]


def _advice(alert):
    event = alert.get("event_type")
    return EXCHANGE_ADVICE.get((exchange_of(alert), event)) or ADVICE.get(event)


def _details(alert):
    return (
        f"Exchange: {exchange_of(alert)}\n"
        f"TM ID: {alert.get('tm_id')}\n"
        f"User ID: {alert.get('user_id')}\n"
        f"Trade Date: {alert.get('trade_date') or 'N/A'}\n"
        f"Previous Status: {_status(alert.get('previous_status')) or 'N/A'}\n"
        f"Current Status: {_status(alert.get('status'))}\n"
        + (f"Previous OTR: {alert['previous_otr']:.2f}\n" if isinstance(alert.get("previous_otr"), (int, float)) else "")
        + f"Current OTR: {_otr(alert)}\n"
        f"Total Orders: {_orders(alert)}\n"
        f"Orders for OTR (Final): {_count(alert.get('final'))}\n"
        f"Total Trades: {_with_previous(alert.get('total_trades'), alert.get('previous_total_trades'))}"
        + (f"\n{_charge(alert)}" if _charge(alert) else "")
    )


def trader_text(alert, emoji=True):
    advice = _advice(alert)
    exchange = exchange_of(alert)
    if alert.get("event_type") == "RISING":
        intro = f"Your {exchange} Order-to-Trade Ratio is still rising."
    elif alert.get("event_type") == "STILL_HIGH":
        intro = f"Your {exchange} Order-to-Trade Ratio has reduced but is still in the {_status(alert.get('status'))} range."
    else:
        intro = f"Your {exchange} Order-to-Trade Ratio status has changed."
    return (
        f"{_title(alert, emoji)}\n\n"
        f"Hello {alert.get('user_name') or 'Trader'},\n"
        f"{intro}\n\n"
        f"{_details(alert)}\n\n"
        + (f"{advice}\n\n" if advice else "")
        + "Please review your order activity and follow RMS instructions."
    )


def rms_text(alert, emoji=True, trader_telegram_linked=None):
    lines = [
        f"{_title(alert, emoji)}\n",
        f"Trader: {alert.get('user_name') or 'N/A'}",
        f"TM Name: {alert.get('tm_name') or 'N/A'}",
        _details(alert),
    ]
    advice = _advice(alert)
    if advice:
        lines.append(f"\n{advice}")
    if trader_telegram_linked is not None:
        lines.append(f"Trader Telegram: {'LINKED' if trader_telegram_linked else 'NOT LINKED'}")
    lines.append("\nSource: OTR Monitoring Utility")
    return "\n".join(lines)


def email_subject(alert, audience):
    prefix = _title(alert, emoji=False)
    who = alert.get("user_name") or alert.get("user_id")
    if audience == "trader":
        return f"{prefix}: your OTR is {_status(alert.get('status'))} ({_otr(alert)})"
    return f"{prefix}: {who} ({alert.get('tm_id')}/{alert.get('user_id')}) OTR {_otr(alert)}"


def test_text(channel):
    return (
        f"✅ OTR {channel} integration test\n\n"
        "This is a connectivity test from the OTR Monitoring Utility. No trader alert was generated."
    )
