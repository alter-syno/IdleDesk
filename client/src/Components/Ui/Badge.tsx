import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/Lib/Utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-border bg-secondary text-secondary-foreground",
        ready: "border-ready/30 bg-ready/10 text-ready",
        soon: "border-soon/30 bg-soon/10 text-soon",
        outline: "border-border bg-transparent text-foreground",
        accent: "border-ring/40 bg-accent text-accent-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
