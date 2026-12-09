"""MCX USER_REPORT: pipe-delimited, one row per (TM ID, User ID), OTR supplied by MCX."""
import csv
import io

from ..exchanges import MCX
from ..otr import classify_otr, trader_key
from .common import ReportValidationError, cell, detail_number, finish, map_header, non_negative, remember_key

EXCHANGE = MCX
DELIMITER = "|"

REQUIRED_COLUMNS = {
    "trade_date": "Trade Date",
    "tm_id": "TM ID",
    "user_id": "USER ID",
    "otr": "OTR",
}

TEXT_COLUMNS = {
    "tm_name": "TM NAME",
    "user_name": "USER NAME",
}

DETAIL_COLUMNS = {
    "total_entry": "Sum Of Entry Confirmed & Stop Loss Triggered (Normal/Spread)",
    "total_modify": "Sum of Modify Confirmed (Normal)",
    "cancelled": "Sum of Cancelled (Normal / Spread)",
    "total_requests": "Sum of Total Requests",
    "total_trades": "Sum of Total Trades",
    "entry_le_1": "Sum of Entry Confirmed & Stop Loss Triggered Less Than Equal 1",
    "entry_gt_1": "Sum of Entry Confirmed & Stop Loss Triggered Greater Than 1",
    "modify_le_1": "Sum of Modify Confirmed Less Than Equal 1",
    "modify_gt_1": "Sum of Modify Confirmed Greater Than 1",
    "final": "Final",
}

COLUMNS = {**REQUIRED_COLUMNS, **TEXT_COLUMNS, **DETAIL_COLUMNS}


def looks_like(header_line):
    names = [part.strip().casefold() for part in header_line.split(DELIMITER)]
    return "tm id" in names and "user id" in names


def _parse_row(values, positions, line_no, thresholds):
    record = {"exchange": EXCHANGE, "trade_date": cell(values, positions, "trade_date")}
    for key in ("tm_id", "user_id"):
        record[key] = cell(values, positions, key)
        if not record[key]:
            raise ValueError(f"Line {line_no}: {COLUMNS[key]} is empty")
    for key in TEXT_COLUMNS:
        record[key] = cell(values, positions, key)
    for key in DETAIL_COLUMNS:
        record[key] = detail_number(cell(values, positions, key))
    otr = non_negative(cell(values, positions, "otr"), "OTR", line_no)
    record["otr"] = round(otr, 6)
    record["status"] = classify_otr(otr, thresholds)
    record["key"] = trader_key(EXCHANGE, record["tm_id"], record["user_id"])
    return record


def parse(text, thresholds):
    reader = csv.reader(io.StringIO(text), delimiter=DELIMITER)
    header = positions = None
    rows, errors, seen_keys = [], [], {}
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
        try:
            record = _parse_row(values, positions, line_no, thresholds)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        if remember_key(record, line_no, seen_keys, errors, "TM ID / User ID"):
            rows.append(record)
    if header is None:
        raise ReportValidationError(["Report is empty"], EXCHANGE)
    return finish(rows, errors, EXCHANGE)
