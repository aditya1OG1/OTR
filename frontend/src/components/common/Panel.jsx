import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * A card section. `fill` makes it grow to the page height with its table scrolling inside
 * (pages with fixed height); put scrolling content in <PanelScroll>.
 */
export default function Panel({ title, subtitle, actions, children, className, fill = false }) {
  return (
    <Card role="region" aria-label={typeof title === "string" ? title : undefined} data-fill={fill || undefined}
      className={cn(fill && "flex min-h-[260px] flex-1 flex-col", className)}>
      {(title || actions) && (
        <CardHeader className="shrink-0">
          <div className="min-w-0">
            {title && <CardTitle>{title}</CardTitle>}
            {subtitle && <CardDescription>{subtitle}</CardDescription>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </CardHeader>
      )}
      {children}
    </Card>
  );
}

/** Scrolling area for a table inside a Panel; the header row sticks to its top. */
export function PanelScroll({ className, children }) {
  return <div data-scroll className={cn("min-h-0 flex-1 overflow-auto border-t", className)}>{children}</div>;
}
