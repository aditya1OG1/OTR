"""Entry point for parsing any exchange's OTR report. The format-specific code lives in domain/parsers/."""
from pathlib import Path

from .otr import DEFAULT_THRESHOLDS, Thresholds
from .parsers import ParsedReport, ReportValidationError, detect_exchange, parse_report_bytes
from .parsers import parse_report_text as _parse_text


def _thresholds_for(thresholds):
    if callable(thresholds) and not isinstance(thresholds, Thresholds):
        return thresholds
    return lambda _exchange: thresholds


def parse_report_text(text, thresholds=DEFAULT_THRESHOLDS):
    """thresholds: one Thresholds for every exchange, or a function exchange -> Thresholds."""
    return _parse_text(text, _thresholds_for(thresholds))


def parse_report_file(path, thresholds=DEFAULT_THRESHOLDS):
    return parse_report_bytes(Path(path).read_bytes(), _thresholds_for(thresholds))


__all__ = ["ParsedReport", "ReportValidationError", "detect_exchange", "parse_report_file", "parse_report_text"]
