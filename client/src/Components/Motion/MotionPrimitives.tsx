"use client";

import { Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Button, type buttonVariants } from "@/Components/Ui/Button";
import type { VariantProps } from "class-variance-authority";
import type { Button as ButtonPrimitive } from "@base-ui/react/button";
import {
  LIST_CONTAINER_VARIANTS,
  LIST_ITEM_VARIANTS,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  PAGE_VARIANTS,
} from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

export function PageTransition({
  routeKey,
  className,
  children,
}: {
  routeKey: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      key={routeKey}
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SkeletonCrossfade({
  loading,
  skeleton,
  children,
  className,
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{loading ? skeleton : children}</div>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: MOTION_DURATION.normal, ease: MOTION_EASE.out }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AnimatedList({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      variants={LIST_CONTAINER_VARIANTS}
      initial="hidden"
      animate="show"
      className={className}
    >
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </motion.div>
  );
}

export function AnimatedListItem({
  layoutId,
  className,
  children,
}: {
  layoutId?: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      layout={!reduced}
      layoutId={layoutId}
      variants={LIST_ITEM_VARIANTS}
      exit="exit"
      transition={MOTION_SPRING.gentle}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SlidingIndicator({
  layoutId,
  className,
}: {
  layoutId: string;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.span
      layoutId={layoutId}
      aria-hidden="true"
      transition={reduced ? { duration: 0 } : MOTION_SPRING.snappy}
      className={cn("pointer-events-none absolute inset-0 rounded-[inherit]", className)}
    />
  );
}

export type ActionStatus = "idle" | "loading" | "success" | "error";

export function ActionButton({
  status = "idle",
  fullWidth = false,
  children,
  className,
  disabled,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    status?: ActionStatus;
    fullWidth?: boolean;
  }) {
  const reduced = useReducedMotion();
  const isError = status === "error";
  const isSuccess = status === "success";
  const isLoading = status === "loading";

  return (
    <motion.div
      className={cn(fullWidth ? "flex w-full" : "inline-flex")}
      whileTap={reduced || disabled || isLoading ? undefined : { scale: 0.97 }}
      animate={isError && !reduced ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.28, ease: MOTION_EASE.out }}
    >
      <Button
        disabled={disabled || isLoading}
        className={cn("relative overflow-hidden", className)}
        {...props}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.span
              key="loading"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: MOTION_DURATION.instant }}
              className="inline-flex items-center gap-1.5"
            >
              <Loader2 className="size-3.5 animate-spin" />
              {children}
            </motion.span>
          ) : isSuccess ? (
            <motion.span
              key="success"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: MOTION_DURATION.instant }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="size-3.5 text-ready" />
              {children}
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: MOTION_DURATION.instant }}
              className="inline-flex items-center gap-1.5"
            >
              {children}
            </motion.span>
          )}
        </AnimatePresence>
      </Button>
    </motion.div>
  );
}

export function ResetReadyPulse({
  ready,
  className,
  children,
}: {
  ready: boolean;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const prevReady = useRef<boolean>(ready);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (!prevReady.current && ready) {
      setPulseKey((k) => k + 1);
    }
    prevReady.current = ready;
  }, [ready]);

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      {pulseKey > 0 && !reduced ? (
        <motion.span
          key={pulseKey}
          aria-hidden="true"
          initial={{ opacity: 0.75, scale: 1 }}
          animate={{ opacity: 0, scale: 1.75 }}
          transition={{ duration: MOTION_DURATION.pulse, ease: MOTION_EASE.out }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-ready"
        />
      ) : null}
      <motion.div
        key={`logo-${pulseKey}`}
        animate={pulseKey > 0 && !reduced ? { scale: [1, 1.12, 1] } : { scale: 1 }}
        transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE.out }}
      >
        {children}
      </motion.div>
    </div>
  );
}
