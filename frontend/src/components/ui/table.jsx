import { cn } from "@/lib/utils";

/** shadcn table parts. Wrap the table in a scrolling element; header cells stick to its top. */
export function Table({ className, ...props }) {
  return <table className={cn("w-full caption-bottom border-collapse text-sm", className)} {...props} />;
}

export function TableHeader({ className, ...props }) {
  return <thead className={cn("[&_tr]:border-b", className)} {...props} />;
}

export function TableBody({ className, ...props }) {
  return <tbody className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

export function TableRow({ className, ...props }) {
  return <tr className={cn("border-b transition-colors hover:bg-accent/60", className)} {...props} />;
}

export function TableHead({ className, ...props }) {
  return (
    <th
      className={cn(
        "sticky top-0 z-10 h-8 bg-secondary px-3 text-left align-middle text-[11px] font-bold tracking-wide whitespace-nowrap text-muted-foreground uppercase first:pl-4 last:pr-4",
        className
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }) {
  return <td className={cn("px-3 py-1.5 align-middle whitespace-nowrap first:pl-4 last:pr-4", className)} {...props} />;
}

export function TableEmpty({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-6 text-center text-muted-foreground">{children}</td>
    </tr>
  );
}
