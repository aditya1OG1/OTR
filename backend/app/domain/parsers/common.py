import math
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation

MAX_REPORTED_ERRORS = 10


class ReportValidationError(ValueError):
    def __init__(self, errors, exchange=None):
        self.errors = list(errors)
        self.exchange = exchange
        super().__init__("; ".join(self.errors[:MAX_REPORTED_ERRORS]))


@dataclass
class ParsedReport:
    rows: list
    exchange: str
    trade_dates: list = field(default_factory=list)
    warnings: list = field(default_factory=list)

    @property
    def row_count(self):
        return len(self.rows)

    @property
    def tm_ids(self):
        return sorted({row["tm_id"] for row in self.rows})


def normalise_header(value):
    return " ".join((value or "").replace("﻿", "").split()).casefold()


def decode(raw):
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ReportValidationError(["Report is not valid UTF-8 or Windows-1252 text"])


def to_decimal(value):
    text = (value or "").strip().replace(",", "")
    if not text:
        return None
    try:
        number = Decimal(text)
    except InvalidOperation:
        return None
    return number if number.is_finite() else None


def detail_number(value):
    number = to_decimal(value)
    if number is None:
        return None
    return int(number) if number == number.to_integral_value() else float(number)


def non_negative(value, label, line_no):
    number = to_decimal(value)
    if number is None:
        raise ValueError(f"Line {line_no}: {label} is empty or not a number ({value!r})")
    result = float(number)
    if result < 0 or math.isnan(result) or math.isinf(result):
        raise ValueError(f"Line {line_no}: {label} cannot be negative ({value!r})")
    return result


def map_header(header, columns, required, exchange):
    """Column positions by key; header names are matched ignoring case and spacing."""
    seen = {}
    errors = []
    for index, name in enumerate(header):
        normalised = normalise_header(name)
        if normalised in seen:
            errors.append(f"Duplicate column {name.strip()!r}")
        seen[normalised] = index
    positions = {}
    for key, label in columns.items():
        index = seen.get(normalise_header(label))
        if index is not None:
            positions[key] = index
        elif key in required:
            errors.append(f"Missing column {label!r}")
    if errors:
        raise ReportValidationError(errors, exchange)
    return positions


def cell(values, positions, key):
    index = positions.get(key)
    return (values[index] or "").strip() if index is not None else ""


def finish(rows, errors, exchange, warnings=()):
    if errors:
        raise ReportValidationError(errors, exchange)
    if not rows:
        raise ReportValidationError(["Report contains no trader rows"], exchange)
    trade_dates = sorted({row["trade_date"] for row in rows if row["trade_date"]})
    return ParsedReport(rows=rows, exchange=exchange, trade_dates=trade_dates, warnings=list(warnings))


def remember_key(record, line_no, seen_keys, errors, id_label):
    if record["key"] in seen_keys:
        errors.append(
            f"Line {line_no}: duplicate trader {id_label} {record['tm_id']} / {record['user_id']} "
            f"(first seen on line {seen_keys[record['key']]})"
        )
        return False
    seen_keys[record["key"]] = line_no
    return True
