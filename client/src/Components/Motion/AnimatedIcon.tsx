"use client";

import { Bell, Check, Clock, Copy, Eye, EyeOff, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MOTION_DURATION, MOTION_EASE } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

export type AnimatedIconKind = "bell" | "clock" | "copy" | "eye" | "trash";

interface AnimatedIconProps {
  kind: AnimatedIconKind;
  active?: boolean;
  open?: boolean;
  className?: string;
}

export function AnimatedIcon({ kind, active = false, open = false, className }: AnimatedIconProps) {
  const reduced = useReducedMotion();

  if (kind === "copy") {
    return (
      <span className={cn("relative inline-flex items-center justify-center", className)}>
        <AnimatePresence mode="wait" initial={false}>
          {active ? (
            <motion.span
              key="check"
              initial={reduced ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.7 }}
              transition={{ duration: MOTION_DURATION.instant, ease: MOTION_EASE.out }}
              className="inline-flex text-ready"
            >
              <Check className={className ?? "size-3.5"} />
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={reduced ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
              transition={{ duration: MOTION_DURATION.instant, ease: MOTION_EASE.out }}
              className="inline-flex"
            >
              <Copy className={className ?? "size-3.5"} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    );
  }

  if (kind === "eye") {
    return (
      <motion.span
        key={open ? "open" : "closed"}
        initial={reduced ? false : { scaleY: 0.25, opacity: 0.7 }}
        animate={{ scaleY: 1, opacity: 1 }}
        whileHover={reduced ? undefined : { scaleY: [1, 0.2, 1] }}
        transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
        className="inline-flex items-center justify-center"
      >
        {open ? (
          <EyeOff className={className ?? "size-4"} />
        ) : (
          <Eye className={className ?? "size-4"} />
        )}
      </motion.span>
    );
  }

  if (kind === "bell") {
    return (
      <motion.span
        className="inline-flex origin-top items-center justify-center"
        whileHover={reduced ? undefined : { rotate: [0, -14, 14, -8, 8, 0] }}
        animate={active && !reduced ? { rotate: [0, -16, 16, -10, 0] } : { rotate: 0 }}
        transition={{ duration: 0.35, ease: MOTION_EASE.out }}
      >
        <Bell className={className ?? "size-4"} />
      </motion.span>
    );
  }

  if (kind === "clock") {
    return (
      <motion.span
        className="inline-flex items-center justify-center"
        whileHover={reduced ? undefined : { rotate: 35 }}
        transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
      >
        <Clock className={className ?? "size-4"} />
      </motion.span>
    );
  }

  return (
    <motion.span
      className="inline-flex origin-bottom-right items-center justify-center"
      whileHover={reduced ? undefined : { rotate: -14, y: -1 }}
      transition={{ duration: MOTION_DURATION.instant, ease: MOTION_EASE.out }}
    >
      <Trash2 className={className ?? "size-3.5"} />
    </motion.span>
  );
}
