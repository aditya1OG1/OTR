import { CircleAlert, Info, TriangleAlert, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";

const ICONS = { info: Info, warning: TriangleAlert, critical: CircleAlert };

export default function Notice({ tone = "info", children, onClose }) {
  if (!children) return null;
  const Icon = ICONS[tone] || Info;
  return (
    <Alert tone={tone} className="shrink-0">
      <Icon />
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="cursor-pointer opacity-70 hover:opacity-100">
          <X className="size-4" />
        </button>
      )}
    </Alert>
  );
}
