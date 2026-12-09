"""OTR charge rules per exchange, as published by the exchange. Change figures here when a circular changes them."""
from dataclasses import dataclass

from .exchanges import MCX, NSE


@dataclass(frozen=True)
class PenaltyRules:
    exchange: str
    free_otr: float
    free_inclusive: bool          # True: OTR <= free_otr is nil (MCX). False: only OTR < free_otr is nil (NSE).
    slabs: tuple                  # (from_otr, to_otr or None, rupees per order)
    min_daily_orders: int         # 0 = no minimum activity condition
    cooling_off_otr: float        # a day at or above this OTR is a "cooling-off day"
    cooling_off_days: int         # cooling-off days needed within the window to trigger the block
    window_days: int              # trading days looked back on, including today
    suspension_after: int | None  # penalised days in the window above which proprietary trading is suspended
    cooling_off_minutes: int
    orders_definition: str
    conditions: tuple
    disclaimer: str
    source: str


MCX_RULES = PenaltyRules(
    exchange=MCX,
    free_otr=50,
    free_inclusive=True,
    slabs=((50, 250, 0.01), (250, 500, 0.05), (500, None, 0.05)),
    min_daily_orders=10000,
    cooling_off_otr=500,
    cooling_off_days=1,
    window_days=1,
    suspension_after=None,
    cooling_off_minutes=15,
    orders_definition=(
        "Final = Entry orders >1 + Modify orders >1 + Cancelled orders. MCX counts only algo orders and excludes "
        "orders within ±1% of LTP; the report does not separate these, so all are counted here."
    ),
    conditions=(
        "Charged to the trading member per trading day, on all its users together.",
        "Nothing is charged unless the member places at least 10,000 orders that day.",
        "No charge while OTR is 50 or below.",
        "OTR 500 or more (with 10,000+ orders): no new orders for the first 15 minutes of the next trading day.",
    ),
    disclaimer=(
        "Estimated figures only. This is calculated by this utility from the published SEBI/MCX algo OTR framework "
        "and the indicative MCX USER_REPORT; it is not an MCX bill. MCX levies the charge only on algo orders, "
        "excludes orders placed within ±1% of LTP, and applies it member-wise for the whole trading day, so the "
        "actual charge can differ. The estimate applies the slabs on an incremental basis (only orders above the free level, each slab at its rate); the maximum, with every order at the band rate, is shown in the calculation. "
        "Always rely on the MCX bill or debit note for the final amount."
    ),
    source="MCX algo OTR framework (SEBI)",
)

NSE_RULES = PenaltyRules(
    exchange=NSE,
    free_otr=50,
    free_inclusive=False,
    slabs=((50, 250, 0.02), (250, 500, 0.10), (500, 1000, 0.15), (1000, 2000, 0.20), (2000, None, 0.25)),
    min_daily_orders=0,
    cooling_off_otr=2000,
    cooling_off_days=3,
    window_days=30,
    suspension_after=10,
    cooling_off_minutes=15,
    orders_definition=(
        "ORDERS from the NSE file: algo order entries, modifications and cancellations, as counted by NSE. NSE "
        "already leaves out orders within ±0.75% of LTP and, from 6 April 2026, equity option orders within ±40% "
        "of the premium or ±₹20 (whichever is higher), and market-maker orders."
    ),
    conditions=(
        "Charged to the trading member per trading day and segment, on all its algo orders and algo trades "
        "together, and collected monthly.",
        "No minimum number of orders: any day with OTR of 50 or more is charged.",
        "Cooling-off: OTR of 2000 or more on 3 days within the last 30 trading days blocks new orders for the "
        "first 15 minutes of the next trading day (risk-reducing orders are still allowed in F&O).",
        "Repeat penalties: charged on more than 10 of the last 30 trading days suspends proprietary trading for "
        "the first hour of the next trading day, across all exchanges.",
    ),
    disclaimer=(
        "Estimated figures only, calculated by this utility from NSE circular NSE/SURV/45016 (14 July 2020, still "
        "in force per NSE/SURV/57388) and the indicative NSE OTR file; it is not an NSE bill. The estimate applies the slabs on an incremental basis; "
        "the maximum (every order at the band rate) is shown in the calculation. The 30-day counts use only the days for which this "
        "utility received an NSE report. Always rely on the NSE bill for the final amount."
    ),
    source="NSE/SURV/45016 (14 Jul 2020); SEBI OTR revision effective 6 Apr 2026",
)

RULES = {MCX: MCX_RULES, NSE: NSE_RULES}
SUPPORTED_EXCHANGES = tuple(RULES)


def rules_for(exchange):
    return RULES.get(exchange)


def is_free(otr, rules):
    return otr <= rules.free_otr if rules.free_inclusive else otr < rules.free_otr


def slab_for(otr, rules):
    """The slab the OTR falls in, or None when it is in the free range."""
    if is_free(otr, rules):
        return None
    for slab in rules.slabs:
        lower, upper, _rate = slab
        if upper is None or otr < upper:
            return slab
    return rules.slabs[-1]


def paise(rate):
    value = round(rate * 100)
    return f"{value} {'paisa' if value == 1 else 'paise'}"


def band_label(otr, rules):
    slab = slab_for(otr, rules)
    if slab is None:
        return f"Nil (OTR {'≤' if rules.free_inclusive else '<'} {rules.free_otr:g})"
    lower, upper, rate = slab
    span = f"OTR {lower:g}–{upper:g}" if upper else f"OTR ≥ {lower:g}"
    return f"{paise(rate)} per order ({span})"


def as_dict(rules):
    return {
        "exchange": rules.exchange,
        "free_otr": rules.free_otr,
        "free_inclusive": rules.free_inclusive,
        "min_daily_orders": rules.min_daily_orders,
        "cooling_off_otr": rules.cooling_off_otr,
        "cooling_off_days": rules.cooling_off_days,
        "window_days": rules.window_days,
        "suspension_after": rules.suspension_after,
        "cooling_off_minutes": rules.cooling_off_minutes,
        "slabs": [{"from_otr": lower, "to_otr": upper, "rate": rate} for lower, upper, rate in rules.slabs],
        "orders_definition": rules.orders_definition,
        "conditions": list(rules.conditions),
        "disclaimer": rules.disclaimer,
        "source": rules.source,
    }
