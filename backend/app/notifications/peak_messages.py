"""Text of peak margin shortfall notifications (client and RMS)."""
from ..domain.peak_alerts import CLEARED, INCREASED, SHORTFALL

TITLES = {
    SHORTFALL: ("🚨", "MCX PEAK MARGIN SHORTFALL"),
    INCREASED: ("📈", "MCX PEAK MARGIN SHORTFALL INCREASED"),
    CLEARED: ("✅", "MCX PEAK MARGIN SHORTFALL CLEARED"),
}


def is_peak_alert(alert):
    return alert.get("kind") == "peak_margin"


def _money(value):
    return f"₹{value:,.2f}" if isinstance(value, (int, float)) else "N/A"


def _title(alert, emoji=True):
    icon, text = TITLES.get(alert.get("event_type"), ("ℹ️", "MCX PEAK MARGIN ALERT"))
    return f"{icon} {text}" if emoji else text


def _snapshot(alert):
    number = alert.get("snapshot_no")
    label = f"Snapshot {number} at {alert.get('snapshot_time')}" if number else f"Snapshot at {alert.get('snapshot_time')}"
    return f"{label} on {alert.get('trade_date')}"


def _details(alert):
    share = alert.get("shortfall_share")
    lines = [
        f"Client Code: {alert.get('client')}",
        f"TM ID: {alert.get('tm_id')}",
        _snapshot(alert),
        f"Margin required: {_money(alert.get('required'))}",
        f"  IM {_money(alert.get('im'))} · ELM {_money(alert.get('elm'))} · Additional {_money(alert.get('additional'))}",
        f"Collateral available: {_money((alert.get('collateral') or 0) + (alert.get('other_credit') or 0))}",
        f"Shortfall: {_money(alert.get('shortfall'))}" + (f" ({share * 100:.1f}% of margin)" if share else ""),
    ]
    if isinstance(alert.get("previous_shortfall"), (int, float)):
        lines.append(f"Previously alerted shortfall: {_money(alert['previous_shortfall'])}")
    peak = alert.get("day_peak") or {}
    if peak.get("shortfall") and peak.get("shortfall") != alert.get("shortfall"):
        lines.append(f"Highest shortfall today: {_money(peak['shortfall'])} at {peak.get('time')}")
    penalty = alert.get("penalty") or {}
    if penalty.get("penalty"):
        lines.append(f"Est. penalty (indicative): ≈ {_money(penalty['penalty'])} + GST "
                     f"({penalty['rate'] * 100:g}% · {penalty.get('reason')})")
    return "\n".join(lines)


def client_text(alert, emoji=True):
    name = alert.get("user_name") or "Client"
    if alert.get("event_type") == CLEARED:
        action = "Thank you. No further action is needed for now."
    else:
        action = "Please add funds or collateral, or reduce positions, to cover the margin. Contact RMS if you need help."
    return f"{_title(alert, emoji)}\n\nHello {name},\n{alert.get('message')}\n\n{_details(alert)}\n\n{action}"


def rms_text(alert, emoji=True, client_telegram_linked=None):
    lines = [f"{_title(alert, emoji)}\n", f"Client: {alert.get('user_name') or 'N/A'}", _details(alert)]
    if client_telegram_linked is not None:
        lines.append(f"Client Telegram: {'LINKED' if client_telegram_linked else 'NOT LINKED'}")
    lines.append("\nSource: MCX Monitoring Utility · Peak margin")
    return "\n".join(lines)


def email_subject(alert, audience):
    title = _title(alert, emoji=False)
    amount = _money(alert.get("shortfall"))
    if audience == "trader":
        return f"{title}: {amount} at {alert.get('snapshot_time')}"
    who = alert.get("user_name") or alert.get("client")
    return f"{title}: {who} ({alert.get('client')}) {amount}"
