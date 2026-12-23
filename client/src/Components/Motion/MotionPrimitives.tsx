"use client";

import type { Button as ButtonPrimitive } from "@base-ui/react/button";
import type { VariantProps } from "class-variance-authority";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Button, type buttonVariants } from "@/Components/Ui/Button";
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
    return (
      <motion.div
        key={routeKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: MOTION_DURATION.fast }}
        className={className}
      >
        {children}
      </motion.div>
    );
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

export function PageReveal({
  loading = false,
  skeleton,
  routeKey,
  className,
  children,
}: {
  loading?: boolean;
  skeleton?: ReactNode;
  routeKey?: string;
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const key = routeKey ?? pathname ?? "page";

  const items = Children.toArray(children);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading && skeleton ? (
        <motion.div
          key={`${key}-skeleton`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: MOTION_EASE.out }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key={`${key}-content`}
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: {
                duration: 0.25,
                ease: MOTION_EASE.out,
                staggerChildren: reduced ? 0 : 0.04,
              },
            },
          }}
          className={className}
        >
          {items.map((child, idx) => {
            const itemKey =
              isValidElement(child) && child.key != null ? String(child.key) : `reveal-${idx}`;
            return (
              <motion.div
                key={itemKey}
                variants={{
                  hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 8 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: reduced ? 0.16 : 0.24,
                      ease: MOTION_EASE.out,
                    },
                  },
                }}
              >
                {child}
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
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
  return (
    <PageReveal loading={loading} skeleton={skeleton} className={className}>
      {children}
    </PageReveal>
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
              <AnimatedIcon kind="loader" active className="size-3.5" />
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
              <AnimatedIcon kind="check" active className="size-3.5 text-ready" />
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
  children,
  className,
}: {
  ready: boolean;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const prevReadyRef = useRef(ready);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    if (!prevReadyRef.current && ready && !reduced) {
      const startId = window.setTimeout(() => setPulsing(true), 0);
      const endId = window.setTimeout(() => setPulsing(false), 700);
      prevReadyRef.current = ready;
      return () => {
        window.clearTimeout(startId);
        window.clearTimeout(endId);
      };
    }
    prevReadyRef.current = ready;
  }, [ready, reduced]);

  return (
    <motion.div
      animate={pulsing ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ duration: MOTION_DURATION.pulse, ease: MOTION_EASE.out }}
      className={cn("relative inline-flex", className)}
    >
      {children}
      {pulsing ? (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0.65, scale: 0.9 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: MOTION_DURATION.pulse, ease: MOTION_EASE.out }}
          className="pointer-events-none absolute inset-0 rounded-[8px] border-2 border-ready"
        />
      ) : null}
    </motion.div>
  );
}
