"use client";

import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { MOTION_SPRING } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

interface SwitchProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function Switch({ checked, onCheckedChange, className, disabled, ...props }: SwitchProps) {
  const reduced = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-input",
        className
      )}
      {...props}
    >
      <motion.span
        layout={!reduced}
        transition={reduced ? { duration: 0 } : MOTION_SPRING.snappy}
        animate={{ x: checked ? 16 : 2 }}
        initial={false}
        className="pointer-events-none block size-4 rounded-full bg-background shadow-xs"
      />
    </button>
  );
}

export { Switch };
