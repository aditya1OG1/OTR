const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The time inside an MCX report ("2026-12-10 14:59:37"), read as written (exchange time, IST),
 * without converting through the browser's time zone.
 */
export function parseReportTime(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(text || ""));
  if (!m) return null;
  return {
    date: `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`,
    time: m[4] ? `${m[4]}:${m[5]}${m[6] ? `:${m[6]}` : ""}` : null,
  };
}

/** The report slot from the file name: USER_REPORT_<TM>_<DDMMYYYY>_<HH-MM>.txt → "15:01". */
export function reportSlot(fileName) {
  const m = /_(\d{2})(\d{2})(\d{4})_(\d{2})-(\d{2})\.[^.]+$/.exec(String(fileName || ""));
  return m ? `${m[4]}:${m[5]}` : null;
}

/** What time the OTR figures are for: data time inside the report, falling back to the file's slot. */
export function reportTiming(report) {
  if (!report) return null;
  const asOf = parseReportTime(report.trade_dates?.[0]);
  const slot = reportSlot(report.file_name);
  return { date: asOf?.date || null, time: asOf?.time || slot, slot, receivedAt: report.processed_at };
}

/** "14:59:37 on 10 Dec 2026" for headings; "" when unknown. */
export function reportTimeText(report) {
  const t = reportTiming(report);
  if (!t || (!t.time && !t.date)) return "";
  return [t.time, t.date && `on ${t.date}`].filter(Boolean).join(" ");
}

/** A report time string as "11:59:28 · 01 Dec 2026". */
export function formatReportTime(text) {
  const t = parseReportTime(text);
  if (!t) return text || "—";
  return t.time ? `${t.time} · ${t.date}` : t.date;
}
