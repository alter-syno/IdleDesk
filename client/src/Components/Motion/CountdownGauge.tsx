"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { MOTION_EASE } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

interface CountdownGaugeProps {
  remainingRatio: number;
  isSoon?: boolean;
  isReady?: boolean;
  size?: "sm" | "hero";
  className?: string;
  mobileCenter?: React.ReactNode;
  children?: React.ReactNode;
}

export function CountdownGauge({
  remainingRatio,
  isSoon = false,
  isReady = false,
  size = "hero",
  className,
  mobileCenter,
  children,
}: CountdownGaugeProps) {
  const reduced = Boolean(useReducedMotion());
  const clamped = isReady ? 0 : Math.max(0, Math.min(1, remainingRatio));
  const prevReadyRef = useRef(isReady);
  const [pulseZero, setPulseZero] = useState(false);

  useEffect(() => {
    if (!prevReadyRef.current && isReady && !reduced) {
      const t1 = window.setTimeout(() => setPulseZero(true), 0);
      const t2 = window.setTimeout(() => setPulseZero(false), 650);
      prevReadyRef.current = isReady;
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    prevReadyRef.current = isReady;
  }, [isReady, reduced]);

  const strokeColor = isReady ? "var(--ready)" : isSoon ? "var(--soon)" : "var(--primary)";

  if (size === "sm") {
    const r = 11;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - clamped);
    return (
      <div
        className={cn(
          "relative inline-flex size-7 shrink-0 items-center justify-center",
          className
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 28" className="size-7 -rotate-90">
          <circle
            cx="14"
            cy="14"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.14}
            strokeWidth={2.5}
          />
          <motion.circle
            cx="14"
            cy="14"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray={circ}
            animate={{ strokeDashoffset: offset }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, ease: MOTION_EASE.out }}
          />
        </svg>
        {pulseZero ? (
          <motion.span
            initial={{ opacity: 0.7, scale: 0.9 }}
            animate={{ opacity: 0, scale: 1.45 }}
            transition={{ duration: 0.55, ease: MOTION_EASE.out }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-ready"
          />
        ) : null}
      </div>
    );
  }

  const r = 64;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped);
  const needleAngle = clamped * 360;

  return (
    <div className={cn("relative flex flex-col items-center gap-3 sm:inline-flex sm:flex-row sm:items-center sm:gap-4", className)}>
      <div className="relative flex size-[200px] shrink-0 items-center justify-center sm:size-28">
        <svg viewBox="0 0 148 148" className="size-full" aria-hidden="true">
          {Array.from({ length: 24 }, (_, idx) => {
            const angle = (idx / 24) * 360;
            const major = idx % 6 === 0;
            return (
              <line
                key={idx}
                x1="74"
                y1={major ? "6" : "9"}
                x2="74"
                y2="13"
                stroke="currentColor"
                strokeOpacity={major ? 0.35 : 0.16}
                strokeWidth={major ? 1.8 : 1}
                transform={`rotate(${angle} 74 74)`}
              />
            );
          })}
          <circle
            cx="74"
            cy="74"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.12}
            strokeWidth={6}
            transform="rotate(-90 74 74)"
          />
          <motion.circle
            cx="74"
            cy="74"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={circ}
            transform="rotate(-90 74 74)"
            animate={{ strokeDashoffset: offset }}
            transition={reduced ? { duration: 0 } : { duration: 0.38, ease: MOTION_EASE.out }}
          />
          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "74px 74px" }}
            animate={{ rotate: needleAngle }}
            transition={reduced ? { duration: 0 } : { duration: 0.38, ease: MOTION_EASE.out }}
          >
            <line
              x1="74"
              y1="74"
              x2="74"
              y2="22"
              stroke={strokeColor}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <circle cx="74" cy="74" r="3.5" fill={strokeColor} />
          </motion.g>
        </svg>
        {mobileCenter ? (
          <div className="pointer-events-none absolute inset-5 flex flex-col items-center justify-center rounded-full bg-card/85 px-2 text-center sm:hidden">
            {mobileCenter}
          </div>
        ) : null}
        {pulseZero ? (
          <motion.span
            initial={{ opacity: 0.7, scale: 0.9 }}
            animate={{ opacity: 0, scale: 1.25 }}
            transition={{ duration: 0.55, ease: MOTION_EASE.out }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-ready"
          />
        ) : null}
      </div>
      {children ? <div className={cn("min-w-0", mobileCenter ? "hidden sm:block" : "")}>{children}</div> : null}
    </div>
  );
}
