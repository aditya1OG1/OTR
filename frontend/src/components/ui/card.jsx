import { cn } from "@/lib/utils";

export function Card({ className, ...props }) {
  return <div className={cn("min-w-0 rounded-xl border bg-card text-card-foreground shadow-md shadow-black/20", className)} {...props} />;
}

export function CardHeader({ className, ...props }) {
  return <div className={cn("flex flex-wrap items-center justify-between gap-2 px-4 py-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return <h2 className={cn("text-[15px] leading-tight font-semibold", className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
  return <p className={cn("mt-0.5 text-xs text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn("px-4 pb-4", className)} {...props} />;
}
