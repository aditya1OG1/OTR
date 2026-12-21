"""Estimated penalty for short collection of client margin (SEBI uniform penalty structure, peak margin).

Per client per day, on the day's highest snapshot shortfall:
  * shortfall < ₹1 lakh and < 10% of the margin required: 0.5% of the shortfall
  * shortfall ≥ ₹1 lakh or ≥ 10% of the margin required: 1% of the shortfall
  * shortfall on more than 3 consecutive trading days, or on more than 5 days in a calendar month: 5%
GST (18%) is charged on top. Estimates only; the MCX penalty file is final.
"""

LOW_RATE = 0.005
HIGH_RATE = 0.01
REPEAT_RATE = 0.05
HIGH_AMOUNT = 100_000
HIGH_SHARE = 0.10
MAX_CONSECUTIVE_DAYS = 3
MAX_DAYS_IN_MONTH = 5
GST_RATE = 0.18

RULES = {
    "source": "SEBI uniform penalty for short collection of client margins (peak margin framework)",
    "slabs": [
        {"condition": "Shortfall below ₹1,00,000 and below 10% of the margin required", "rate": LOW_RATE},
        {"condition": "Shortfall ₹1,00,000 or more, or 10% or more of the margin required", "rate": HIGH_RATE},
        {"condition": "Shortfall on more than 3 consecutive trading days, or on more than 5 days in a month",
         "rate": REPEAT_RATE},
    ],
    "gst_rate": GST_RATE,
    "basis": "The day's highest shortfall across MCX peak margin snapshots, for each client.",
    "disclaimer": (
        "Estimate only. Calculated by this utility from the MCX peak margin snapshot files; MCX applies the "
        "penalty from its own records and the penalty file it publishes is final. The repeat (5%) rule counts only "
        "the days this utility has snapshot files for."
    ),
}


def repeat_counts(history, client, day):
    """(consecutive trading days with a shortfall ending on `day`, days with a shortfall in `day`'s month).

    `history` maps ISO day -> {client: peak shortfall} for every trading day with snapshot files."""
    days = sorted(d for d in history if d <= day)
    consecutive = 0
    for d in reversed(days):
        if (history[d].get(client) or 0) > 0:
            consecutive += 1
        else:
            break
    month = day[:7]
    in_month = sum(1 for d in days if d[:7] == month and (history[d].get(client) or 0) > 0)
    return consecutive, in_month


def estimate(shortfall, required, consecutive=1, in_month=1):
    if shortfall <= 0:
        return {"rate": 0.0, "penalty": 0.0, "gst": 0.0, "total": 0.0, "reason": "No shortfall", "repeat": False}
    share = shortfall / required if required else 1.0
    repeat = consecutive > MAX_CONSECUTIVE_DAYS or in_month > MAX_DAYS_IN_MONTH
    if repeat:
        rate = REPEAT_RATE
        reason = (f"Shortfall on {consecutive} consecutive trading days" if consecutive > MAX_CONSECUTIVE_DAYS
                  else f"Shortfall on {in_month} days this month")
    elif shortfall < HIGH_AMOUNT and share < HIGH_SHARE:
        rate, reason = LOW_RATE, "Below ₹1 lakh and below 10% of margin"
    else:
        rate = HIGH_RATE
        reason = "₹1 lakh or more" if shortfall >= HIGH_AMOUNT else "10% or more of margin"
    penalty = round(shortfall * rate, 2)
    gst = round(penalty * GST_RATE, 2)
    return {"rate": rate, "penalty": penalty, "gst": gst, "total": round(penalty + gst, 2), "reason": reason,
            "repeat": repeat, "share": round(share, 4)}


def client_estimate(peak, history, client, day):
    consecutive, in_month = repeat_counts(history, client, day)
    result = estimate(peak.get("shortfall") or 0, peak.get("required") or 0, consecutive, in_month)
    result.update(consecutive_days=consecutive, days_in_month=in_month)
    return result


