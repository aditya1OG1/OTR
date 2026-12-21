"""MCX peak margin snapshot files and MCX penalty files.

Peak margin: MCX_PeakMargin<TM>_<YYYYMMDD>_<NN>.csv, no header, one row per client:
    Date, Snapshot time, CM ID, TM ID, Client, IM, ELM, Additional margin, Total margin,
    Allocated collateral, Other credit, Shortfall
Total margin = IM + ELM + Additional; Shortfall = max(0, Total margin - Allocated collateral - Other credit).

Penalty: Penalty_MCXCCL_CO_0_CM_<TM>_<YYYYMMDD>_F_0000.csv, with a header row, one row per client and day.
"""
import csv
import io
import re
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

PEAK_COLUMNS = ("date", "time", "cm_id", "tm_id", "client", "im", "elm", "additional", "required",
                "collateral", "other_credit", "shortfall")
AMOUNT_FIELDS = PEAK_COLUMNS[5:]
OWN_ACCOUNT = "*OWN*"
PEAK_NAME = re.compile(r"PeakMargin_?(?P<tm>[^_]+)_(?P<date>\d{8})_(?P<no>\d+)", re.IGNORECASE)
PENALTY_NAME = re.compile(r"^Penalty_", re.IGNORECASE)
SUM_TOLERANCE = 0.05
MAX_ERRORS = 50


class PeakFileError(ValueError):
    def __init__(self, errors):
        self.errors = list(errors)
        super().__init__("; ".join(self.errors[:3]) + (f" (+{len(self.errors) - 3} more)" if len(self.errors) > 3 else ""))


@dataclass
class PeakSnapshot:
    trade_date: str
    time: str
    number: int | None
    tm_id: str
    cm_id: str
    rows: list = field(default_factory=list)
    warnings: list = field(default_factory=list)


def is_peak_file(name):
    return bool(PEAK_NAME.search(str(name)))


def is_penalty_file(name):
    return bool(PENALTY_NAME.match(str(name)))


def snapshot_number(name):
    match = PEAK_NAME.search(str(name))
    return int(match.group("no")) if match else None


def _text(path):
    raw = Path(path).read_bytes()
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "replace")


def _amount(value):
    return round(float(str(value).replace(",", "").strip() or 0), 2)


def _date(value):
    return datetime.strptime(value.strip().upper(), "%d%b%Y").date().isoformat()


def parse_peak_file(path, file_name=None):
    file_name = file_name or Path(path).name
    reader = csv.reader(io.StringIO(_text(path)))
    rows, errors, warnings = [], [], []
    dates, times, tms, cms = set(), set(), set(), set()
    for line_no, cells in enumerate(reader, start=1):
        if not any(c.strip() for c in cells):
            continue
        cells = [c.strip() for c in cells]
        if len(cells) < len(PEAK_COLUMNS):
            errors.append(f"Line {line_no}: expected {len(PEAK_COLUMNS)} columns, found {len(cells)}")
        else:
            try:
                row = dict(zip(PEAK_COLUMNS, cells))
                day = _date(row["date"])
                amounts = {name: _amount(row[name]) for name in AMOUNT_FIELDS}
            except ValueError as exc:
                errors.append(f"Line {line_no}: {exc}")
            else:
                if not row["client"]:
                    errors.append(f"Line {line_no}: client code is empty")
                else:
                    expected = amounts["im"] + amounts["elm"] + amounts["additional"]
                    if abs(expected - amounts["required"]) > SUM_TOLERANCE:
                        warnings.append(f"Line {line_no}: IM + ELM + Additional ({expected:,.2f}) differs from Total margin")
                    dates.add(day)
                    times.add(row["time"])
                    tms.add(row["tm_id"])
                    cms.add(row["cm_id"])
                    rows.append({"client": row["client"], "own": row["client"] == OWN_ACCOUNT, **amounts})
        if len(errors) >= MAX_ERRORS:
            break
    if not rows and not errors:
        errors.append("The file has no client rows")
    for label, values in (("date", dates), ("snapshot time", times), ("TM ID", tms)):
        if len(values) > 1:
            errors.append(f"More than one {label} in the file: {', '.join(sorted(values))}")
    if errors:
        raise PeakFileError(errors)
    return PeakSnapshot(trade_date=dates.pop(), time=times.pop(), number=snapshot_number(file_name), tm_id=tms.pop(),
                        cm_id=cms.pop(), rows=rows, warnings=warnings[:MAX_ERRORS])


PENALTY_FIELDS = {
    "PnltyDt": "penalty_date", "TxDtTm": "trade_date", "ClrMmbId": "cm_id", "BrkrOrCtdnPtcptId": "tm_id",
    "ClntId": "client", "PnltyTp": "type", "DfcitAmt": "shortfall", "PnltyAmt": "penalty", "GSTAmt": "gst",
    "TtlPnltyAmt": "total", "Rmks": "remarks",
}


def parse_penalty_file(path):
    reader = csv.DictReader(io.StringIO(_text(path)))
    missing = [name for name in ("PnltyDt", "ClntId", "PnltyAmt") if name not in (reader.fieldnames or [])]
    if missing:
        raise PeakFileError([f"Not an MCX penalty file: missing column(s) {', '.join(missing)}"])
    rows, errors = [], []
    for line_no, raw in enumerate(reader, start=2):
        row = {target: (raw.get(source) or "").strip() for source, target in PENALTY_FIELDS.items()}
        try:
            for name in ("shortfall", "penalty", "gst", "total"):
                row[name] = _amount(row[name]) if row[name] else 0.0
        except ValueError as exc:
            errors.append(f"Line {line_no}: {exc}")
            continue
        if not row["total"]:
            row["total"] = round(row["penalty"] + row["gst"], 2)
        rows.append(row)
    if errors:
        raise PeakFileError(errors)
    return rows
