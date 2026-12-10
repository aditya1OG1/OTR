import { cn } from "@/lib/utils";

/** Label / value grid used in dialogs. */
export function DetailGrid({ className, children }) {
  return <dl className={cn("m-0 grid grid-cols-2 gap-x-4 gap-y-2.5 md:grid-cols-4", className)}>{children}</dl>;
}

export function Detail({ label, children, className }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="m-0 mt-0.5 break-words">{children}</dd>
    </div>
  );
}

export function SectionTitle({ className, children }) {
  return <h4 className={cn("mt-4 mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase", className)}>{children}</h4>;
}
