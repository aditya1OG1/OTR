import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef(function Input({ className, type = "text", ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-8 w-full min-w-0 rounded-md border border-input bg-secondary/60 px-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50",
        "file:mr-3 file:h-6 file:cursor-pointer file:rounded file:border file:border-input file:bg-accent file:px-2 file:text-xs file:text-foreground",
        className
      )}
      {...props}
    />
  );
});
