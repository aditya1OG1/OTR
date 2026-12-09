"""Picks the parser for a report by looking at its header line."""
from . import mcx, nse
from .common import ParsedReport, ReportValidationError, decode

PARSERS = (mcx, nse)
SUPPORTED = "MCX USER_REPORT (pipe-separated) or NSE FAO_ORDER_TO_TRADE_RATIO (CSV)"


def _header_line(text):
    for line in text.splitlines():
        if line.strip():
            return line
    return ""


def detect_exchange(text):
    header = _header_line(text)
    for parser in PARSERS:
        if parser.looks_like(header):
            return parser.EXCHANGE
    return None


def parse_report_text(text, thresholds_for):
    """thresholds_for(exchange) -> Thresholds."""
    header = _header_line(text)
    if not header:
        raise ReportValidationError(["Report is empty"])
    for parser in PARSERS:
        if parser.looks_like(header):
            return parser.parse(text, thresholds_for(parser.EXCHANGE))
    raise ReportValidationError([f"Unrecognised report format. Supported: {SUPPORTED}. BSE is not supported yet."])


def parse_report_bytes(raw, thresholds_for):
    return parse_report_text(decode(raw), thresholds_for)


__all__ = ["ParsedReport", "ReportValidationError", "detect_exchange", "parse_report_bytes", "parse_report_text"]
