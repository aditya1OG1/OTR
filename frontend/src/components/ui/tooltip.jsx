import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({ className, sideOffset = 4, ...props }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn("z-50 max-w-sm rounded-md border bg-popover px-2.5 py-1.5 text-xs leading-relaxed whitespace-pre-line text-popover-foreground shadow-lg", className)}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
}
