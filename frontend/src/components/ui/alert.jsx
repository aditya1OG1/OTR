import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", {
  variants: {
    tone: {
      info: "border-info/35 bg-info/10 text-blue-200",
      warning: "border-warning/35 bg-warning/10 text-amber-200",
      critical: "border-critical/35 bg-critical/10 text-red-200",
    },
  },
  defaultVariants: { tone: "info" },
});

export function Alert({ className, tone, ...props }) {
  return <div role={tone === "critical" ? "alert" : "status"} className={cn(alertVariants({ tone }), className)} {...props} />;
}
