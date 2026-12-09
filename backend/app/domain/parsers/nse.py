"""NSE FAO_ORDER_TO_TRADE_RATIO: comma-separated, one row per (BROKER, DEALERID), plus a 'Total' row per broker."""
import csv
import io
from datetime import datetime

from ..exchanges import NSE
from ..otr import classify_otr, trader_key
from .common import ReportValidationError, cell, finish, map_header, non_negative, remember_key

EXCHANGE = NSE
DELIMITER = ","
TOTAL_ROW = "total"
DATE_FORMATS = ("%d-%b-%Y %H:%M:%S", "%d-%b-%Y")

COLUMNS = {
    "tm_id": "BROKER",
    "user_id": "DEALERID",
    "final": "ORDERS",
    "total_trades": "TRADES",
    "otr": "RATIO",
    "trade_date": "OTR_DATE",
}
REQUIRED_COLUMNS = COLUMNS


def looks_like(header_line):
    names = [part.strip().casefold() for part in header_line.split(DELIMITER)]
    return "broker" in names and "dealerid" in names and "ratio" in names


def normalise_date(value):
    """'07-Dec-2026 12:00:00' -> '2026-12-07 12:00:00' so it sorts and groups like MCX dates."""
    text = (value or "").strip()
    for fmt in DATE_FORMATS:
        try:
            parsed = datetime.strptime(text, fmt)
        except ValueError:
            continue
        return parsed.strftime("%Y-%m-%d %H:%M:%S" if ":" in fmt else "%Y-%m-%d")
    return text


def _count(values, positions, key, line_no):
    number = non_negative(cell(values, positions, key), COLUMNS[key], line_no)
    return int(number) if number == int(number) else number


def _parse_row(values, positions, line_no, thresholds):
    record = {"exchange": EXCHANGE, "trade_date": normalise_date(cell(values, positions, "trade_date"))}
    for key in ("tm_id", "user_id"):
        record[key] = cell(values, positions, key)
        if not record[key]:
            raise ValueError(f"Line {line_no}: {COLUMNS[key]} is empty")
    record["tm_name"] = ""
    record["user_name"] = ""
    record["final"] = _count(values, positions, "final", line_no)
    record["total_trades"] = _count(values, positions, "total_trades", line_no)
    otr = non_negative(cell(values, positions, "otr"), "RATIO", line_no)
    record["otr"] = round(otr, 6)
    record["status"] = classify_otr(otr, thresholds)
    record["key"] = trader_key(EXCHANGE, record["tm_id"], record["user_id"])
    return record


def _check_totals(rows, totals):
    """The file's 'Total' row must equal the sum of its dealer rows; a mismatch is reported, not fatal."""
    warnings = []
    for broker, (line_no, orders, trades) in totals.items():
        dealers = [r for r in rows if r["tm_id"] == broker]
        summed = (sum(r["final"] for r in dealers), sum(r["total_trades"] for r in dealers))
        if summed != (orders, trades):
            warnings.append(
                f"Line {line_no}: Total row for broker {broker} says {orders} orders / {trades} trades, "
                f"but the dealer rows add up to {summed[0]} / {summed[1]}"
            )
    return warnings


def parse(text, thresholds):
    reader = csv.reader(io.StringIO(text), delimiter=DELIMITER)
    header = positions = None
    rows, errors, seen_keys, totals = [], [], {}, {}
    for line_no, values in enumerate(reader, start=1):
        if not values or not any((v or "").strip() for v in values):
            continue
        if header is None:
            header = values
            positions = map_header(header, COLUMNS, REQUIRED_COLUMNS, EXCHANGE)
            continue
        if len(values) != len(header):
            errors.append(f"Line {line_no}: expected {len(header)} fields, found {len(values)}")
            continue
        if cell(values, positions, "user_id").casefold() == TOTAL_ROW:
            try:
                broker = cell(values, positions, "tm_id")
                totals[broker] = (line_no, _count(values, positions, "final", line_no),
                                  _count(values, positions, "total_trades", line_no))
            except ValueError as exc:
                errors.append(str(exc))
            continue
        try:
            record = _parse_row(values, positions, line_no, thresholds)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        if remember_key(record, line_no, seen_keys, errors, "BROKER / DEALERID"):
            rows.append(record)
    if header is None:
        raise ReportValidationError(["Report is empty"], EXCHANGE)
    return finish(rows, errors, EXCHANGE, _check_totals(rows, totals) if not errors else ())
