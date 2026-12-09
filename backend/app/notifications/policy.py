from ..domain.alert_engine import AUDIENCES, CHANNELS

PENDING = "pending"
SENT = "sent"
FAILED = "failed"
SKIPPED = "skipped"
DISABLED = "disabled"
TERMINAL_STATUSES = (SENT, FAILED, SKIPPED, DISABLED)


def disabled_reason(settings, channel, audience):
    if channel == "email":
        if not settings.email_enabled:
            return "Email notifications are disabled"
        if not settings.email_configured:
            return "SMTP is not configured"
        if audience == "trader" and not settings.email_trader_enabled:
            return "Trader email notifications are disabled"
        if audience == "rms" and not settings.email_rms_enabled:
            return "RMS email notifications are disabled"
        if audience == "rms" and not settings.email_rms_recipients:
            return "EMAIL_RMS_RECIPIENTS is empty"
        return None
    if channel == "telegram":
        if not settings.telegram_enabled:
            return "Telegram notifications are disabled"
        if not settings.telegram_configured:
            return "TELEGRAM_BOT_TOKEN is not configured"
        if audience == "trader" and not settings.telegram_trader_enabled:
            return "Trader Telegram notifications are disabled"
        if audience == "rms" and not settings.telegram_rms_enabled:
            return "RMS Telegram notifications are disabled"
        if audience == "rms" and not settings.telegram_rms_chat_id:
            return "TELEGRAM_RMS_CHAT_ID is empty"
        return None
    return f"Unknown channel {channel}"


def plan_deliveries(settings, now_iso):
    plan = []
    for channel in CHANNELS:
        for audience in AUDIENCES:
            reason = disabled_reason(settings, channel, audience)
            plan.append({
                "channel": channel,
                "audience": audience,
                "status": DISABLED if reason else PENDING,
                "attempts": 0,
                "next_attempt_at": now_iso,
                "last_error": reason,
                "sent_at": None,
                "target": None,
            })
    return plan


def channel_summary(settings):
    summary = {}
    for channel in CHANNELS:
        summary[channel] = {
            audience: {"enabled": disabled_reason(settings, channel, audience) is None,
                       "reason": disabled_reason(settings, channel, audience)}
            for audience in AUDIENCES
        }
    return summary
