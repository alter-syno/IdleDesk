"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  "btn-magnetic group/button relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-transparent bg-clip-padding text-[14px] font-medium whitespace-nowrap transition-[transform,colors] duration-150 active:scale-[0.97] disabled:active:scale-100 outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline:
          "border-border bg-background hover:bg-secondary hover:text-foreground aria-expanded:bg-secondary",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary",
        ghost: "hover:bg-secondary hover:text-foreground aria-expanded:bg-secondary",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-1.5 px-3.5",
        xs: "h-7 gap-1 rounded-[8px] px-2.5 text-[13px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-[12px] px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-2 px-4 text-[14px]",
        icon: "size-9",
        "icon-xs": "size-7 rounded-[8px] [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-[12px]",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  onPointerMove,
  onPointerLeave,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  function handlePointerMove(
    event: Parameters<NonNullable<ComponentProps<typeof ButtonPrimitive>["onPointerMove"]>>[0]
  ) {
    onPointerMove?.(event);
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const dx = Math.max(-3, Math.min(3, (x / Math.max(1, rect.width) - 0.5) * 6));
    const dy = Math.max(-2, Math.min(2, (y / Math.max(1, rect.height) - 0.5) * 4));
    event.currentTarget.style.setProperty("--btn-x", `${x}px`);
    event.currentTarget.style.setProperty("--btn-y", `${y}px`);
    event.currentTarget.style.setProperty("--btn-tx", `${dx}px`);
    event.currentTarget.style.setProperty("--btn-ty", `${dy}px`);
  }

  function handlePointerLeave(
    event: Parameters<NonNullable<ComponentProps<typeof ButtonPrimitive>["onPointerLeave"]>>[0]
  ) {
    onPointerLeave?.(event);
    event.currentTarget.style.setProperty("--btn-tx", "0px");
    event.currentTarget.style.setProperty("--btn-ty", "0px");
  }

  return (
    <ButtonPrimitive
      data-slot="button"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
