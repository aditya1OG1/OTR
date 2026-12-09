export const STATUS_TONE = { processed: "normal", rejected: "critical", duplicate: "neutral" };
export const SOURCE_LABEL = { ftps: "MCX · FTPS", sftp: "MCX · SFTP", upload: "Manual upload", inbox: "Inbox folder" };

export function fileType(name) {
  const ext = String(name || "").split(".").pop();
  return ext && ext !== name ? ext.slice(0, 4).toUpperCase() : "FILE";
}
