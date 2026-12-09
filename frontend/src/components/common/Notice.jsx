export default function Notice({ tone = "info", children, onClose }) {
  if (!children) return null;
  return (
    <div className={`notice ${tone}`} role={tone === "critical" ? "alert" : "status"}>
      <div>{children}</div>
      {onClose && (
        <button type="button" className="icon-button" onClick={onClose} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
