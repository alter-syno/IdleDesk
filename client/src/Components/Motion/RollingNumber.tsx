"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { memo, useEffect, useRef, useState } from "react";
import { MOTION_EASE } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

const DigitSlot = memo(function DigitSlot({
  char,
  direction,
  reduced,
}: {
  char: string;
  direction: "up" | "down";
  reduced: boolean;
}) {
  if (reduced) {
    return <span className="inline-block w-[1ch] text-center tabular-nums">{char}</span>;
  }

  const enterY = direction === "down" ? "-100%" : "100%";
  const exitY = direction === "down" ? "100%" : "-100%";

  return (
    <span className="relative inline-flex h-[1.15em] w-[1ch] items-center justify-center overflow-hidden align-bottom leading-[1.15em] tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ y: enterY, opacity: 0.5 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: exitY, opacity: 0.5 }}
          transition={{ duration: 0.16, ease: MOTION_EASE.out }}
          className="inline-flex h-full w-full items-center justify-center leading-none"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
});

export function RollingNumber({
  value,
  text,
  direction = "down",
  className,
}: {
  value?: number;
  text?: string;
  direction?: "up" | "down";
  className?: string;
}) {
  const reduced = Boolean(useReducedMotion());
  const prevValueRef = useRef<number | undefined>(value);
  const [statDirection, setStatDirection] = useState<"up" | "down">(direction);

  useEffect(() => {
    if (typeof value === "number" && typeof prevValueRef.current === "number") {
      if (value > prevValueRef.current) {
        setStatDirection("up");
      } else if (value < prevValueRef.current) {
        setStatDirection("down");
      }
      prevValueRef.current = value;
    }
  }, [value]);

  const resolvedText = typeof value === "number" ? String(value) : (text ?? "");
  const effectiveDir = typeof value === "number" ? statDirection : direction;

  return (
    <span
      className={cn("inline-flex items-baseline tabular-nums", className)}
      aria-label={resolvedText}
    >
      <span aria-hidden="true" className="inline-flex items-baseline">
        {Array.from(resolvedText).map((char, idx) =>
          char >= "0" && char <= "9" ? (
            <DigitSlot key={`slot-${idx}`} char={char} direction={effectiveDir} reduced={reduced} />
          ) : (
            <span key={`sep-${idx}`} className="whitespace-pre">
              {char}
            </span>
          )
        )}
      </span>
    </span>
  );
}
