"""Estimated OTR charges per member and day, using each exchange's rules (domain/penalty_rules.py)."""
from .exchanges import exchange_of
from .otr_history import window_stats
from .penalty_rules import MCX_RULES, SUPPORTED_EXCHANGES, as_dict, band_label, rules_for, slab_for

SUM_FIELDS = (
    "total_requests", "total_entry", "total_modify", "cancelled", "entry_gt_1", "modify_gt_1", "final", "total_trades",
)
METHODS = {
    "low": "Incremental slabs: only the orders above the free level (50 × trades) are charged, each slab of orders at its own rate. This is the estimate shown.",
    "high": "Every order counted for OTR charged at the rate of the band the OTR falls in. Shown only as an upper limit.",
}
USER_FIELDS = ("key", "user_id", "user_name", "status", "otr", "final", "total_trades", "total_requests", "total_entry",
               "total_modify", "cancelled", "entry_gt_1", "modify_gt_1")


def trading_day(trade_date):
    text = str(trade_date or "").strip()
    return text.split()[0] if text else None


def _number(value):
    return value if isinstance(value, (int, float)) else 0


def _rupees(value):
    return round(value + 1e-9, 2)


def ratio(orders, trades):
    if trades:
        return orders / trades
    return float(orders)


def band_rate(otr, rules=MCX_RULES):
    slab = slab_for(otr, rules)
    return slab[2] if slab else 0.0


def _slab_rows(final, trades, rules):
    rows = []
    for lower, upper, rate in rules.slabs:
        start = lower * trades
        end = final if upper is None else min(final, upper * trades)
        orders = max(0, end - start)
        rows.append({"from_otr": lower, "to_otr": upper, "rate": rate, "orders_from": start,
                     "orders_to": None if upper is None else upper * trades, "orders": orders,
                     "amount": _rupees(orders * rate)})
    return rows


def _reason(rules, eligible, total_orders, otr):
    if not eligible:
        return f"Not applicable: {total_orders:,} orders is below the {rules.min_daily_orders:,} orders/day threshold."
    if slab_for(otr, rules) is None:
        return f"Nil: OTR {otr:.2f} is {'not above' if rules.free_inclusive else 'below'} {rules.free_otr:g}."
    return None


def _history_flags(rules, today, stats):
    """Cooling-off and suspension, from today's values plus the trading days before it."""
    if rules.window_days <= 1:
        return {"cooling_off": today["cooling_off_day"], "suspension_risk": False, "history": None}
    stats = stats or {"window_days": rules.window_days, "days_with_data": 1,
                      "cooling_off_days": int(today["cooling_off_day"]), "penalised_days": int(today["chargeable"]),
                      "first_day": None}
    suspension = (rules.suspension_after is not None and today["chargeable"]
                  and stats["penalised_days"] > rules.suspension_after)
    return {"cooling_off": stats["cooling_off_days"] >= rules.cooling_off_days, "suspension_risk": suspension,
            "history": stats}


def estimate_charge(orders_for_otr, trades, total_orders, otr=None, rules=MCX_RULES, history_stats=None):
    final = _number(orders_for_otr)
    trades = _number(trades)
    total_orders = _number(total_orders)
    otr = ratio(final, trades) if otr is None else otr
    eligible = total_orders >= rules.min_daily_orders
    slabs = _slab_rows(final, trades, rules)
    rate = band_rate(otr, rules)
    slab_total = _rupees(sum(slab["amount"] for slab in slabs))
    band_total = _rupees(final * rate)
    chargeable = eligible and slab_for(otr, rules) is not None
    today = {"chargeable": chargeable, "cooling_off_day": eligible and otr >= rules.cooling_off_otr}
    return {
        "exchange": rules.exchange,
        "otr": round(otr, 2),
        "orders_for_otr": final,
        "trades": trades,
        "total_orders": total_orders,
        "free_orders": min(final, rules.free_otr * trades),
        "eligible": eligible,
        "chargeable": chargeable,
        "band": band_label(otr, rules),
        "rate": rate,
        "slabs": slabs,
        "slab_total": slab_total,
        "band_total": band_total,
        "low": slab_total if chargeable else 0.0,
        "high": band_total if chargeable else 0.0,
        "cooling_off_day": today["cooling_off_day"],
        **_history_flags(rules, today, history_stats),
        "reason": _reason(rules, eligible, total_orders, otr),
    }


def _group(traders):
    groups = {}
    for trader in traders:
        exchange = exchange_of(trader)
        if exchange not in SUPPORTED_EXCHANGES:
            continue
        key = (exchange, str(trader.get("tm_id")), trading_day(trader.get("trade_date")))
        member = groups.setdefault(key, {"exchange": exchange, "tm_id": key[1], "tm_name": trader.get("tm_name"),
                                         "trading_day": key[2], "trade_date": trader.get("trade_date"),
                                         "totals": {field: 0 for field in SUM_FIELDS}, "users": []})
        for field in SUM_FIELDS:
            member["totals"][field] += _number(trader.get(field))
        member["users"].append(trader)
    return groups.values()


def _member_estimate(member, history):
    rules = rules_for(member["exchange"])
    totals = member["totals"]
    total_orders = totals["total_requests"] or totals["final"]
    otr = ratio(totals["final"], totals["total_trades"])
    stats = None
    if history is not None and rules.window_days > 1:
        today = {"chargeable": slab_for(otr, rules) is not None and total_orders >= rules.min_daily_orders,
                 "cooling_off_day": otr >= rules.cooling_off_otr and total_orders >= rules.min_daily_orders}
        stats = window_stats(history, rules.exchange, member["tm_id"], member["trading_day"], rules.window_days, today)
    return estimate_charge(totals["final"], totals["total_trades"], total_orders, rules=rules, history_stats=stats)


def member_estimates(traders, history=None):
    """Charge estimates per exchange, member and day. Exchanges without known rules are left out."""
    members = []
    for member in _group(traders):
        estimate = _member_estimate(member, history)
        final = member["totals"]["final"]
        users = []
        for trader in member["users"]:
            share = _number(trader.get("final")) / final if final else 0.0
            users.append({**{f: trader.get(f) for f in USER_FIELDS}, "share": round(share, 6),
                          "share_low": _rupees(estimate["low"] * share), "share_high": _rupees(estimate["high"] * share)})
        users.sort(key=lambda u: (_number(u["final"]), _number(u["otr"])), reverse=True)
        members.append({**{k: member[k] for k in ("exchange", "tm_id", "tm_name", "trading_day", "trade_date", "totals")},
                        "user_count": len(users), "estimate": estimate, "users": users})
    members.sort(key=lambda m: (m["estimate"]["low"], m["estimate"]["otr"]), reverse=True)
    return members


def member_day_entries(traders):
    """(exchange, tm_id, day, values) for the OTR history, one per member and day."""
    return [(m["exchange"], m["tm_id"], m["trading_day"], {
        "otr": m["estimate"]["otr"], "orders": m["estimate"]["orders_for_otr"], "trades": m["estimate"]["trades"],
        "chargeable": m["estimate"]["chargeable"], "cooling_off_day": m["estimate"]["cooling_off_day"],
    }) for m in member_estimates(traders)]


CHARGE_FIELDS = ("eligible", "chargeable", "cooling_off", "cooling_off_day", "suspension_risk", "history", "band",
                 "low", "high", "reason")


def trader_charges(traders, history=None):
    charges = {}
    for member in member_estimates(traders, history):
        estimate = member["estimate"]
        for user in member["users"]:
            charges[user["key"]] = {
                "exchange": member["exchange"],
                "tm_id": member["tm_id"],
                "member_otr": estimate["otr"],
                "member_total_orders": estimate["total_orders"],
                "member_orders_for_otr": estimate["orders_for_otr"],
                **{field: estimate[field] for field in CHARGE_FIELDS},
                "share": user["share"],
                "share_low": user["share_low"],
                "share_high": user["share_high"],
            }
    return charges


def with_charges(traders, history=None):
    charges = trader_charges(traders, history)
    return [{**trader, "charge": charges.get(trader.get("key"))} for trader in traders]


def rules(exchange=None):
    """Rules of one exchange (or of every exchange with rules), for the Penalty page."""
    codes = [exchange] if exchange else list(SUPPORTED_EXCHANGES)
    return {code: {**as_dict(rules_for(code)), "methods": METHODS} for code in codes if rules_for(code)}
