"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { POPOVER_VARIANTS } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

const VIEWPORT_PADDING = 12;
const OFFSET = 8;

export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tipRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tip = tipRef.current;
    if (!trigger || !tip) return;

    const rect = trigger.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = 0;
    let left = 0;

    if (side === "top") {
      top = rect.top - tipRect.height - OFFSET;
      left = rect.left + rect.width / 2 - tipRect.width / 2;
      if (top < VIEWPORT_PADDING) {
        top = rect.bottom + OFFSET;
      }
    } else if (side === "bottom") {
      top = rect.bottom + OFFSET;
      left = rect.left + rect.width / 2 - tipRect.width / 2;
      if (top + tipRect.height > vh - VIEWPORT_PADDING) {
        top = rect.top - tipRect.height - OFFSET;
      }
    } else if (side === "left") {
      top = rect.top + rect.height / 2 - tipRect.height / 2;
      left = rect.left - tipRect.width - OFFSET;
      if (left < VIEWPORT_PADDING) {
        left = rect.right + OFFSET;
      }
    } else {
      top = rect.top + rect.height / 2 - tipRect.height / 2;
      left = rect.right + OFFSET;
      if (left + tipRect.width > vw - VIEWPORT_PADDING) {
        left = rect.left - tipRect.width - OFFSET;
      }
    }

    left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - tipRect.width - VIEWPORT_PADDING));
    top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - tipRect.height - VIEWPORT_PADDING));

    setCoords({ top, left });
  }, [side]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(updatePosition);
    const onResizeOrScroll = () => updatePosition();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        tipRef.current &&
        !tipRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, updatePosition]);

  return (
    <span
      ref={triggerRef}
      aria-describedby={open ? tooltipId : undefined}
      className={cn("inline-flex", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={(e) => {
        if (window.matchMedia("(hover: none)").matches) {
          const target = e.target as HTMLElement | null;
          if (!target?.closest("a,button")) {
            setOpen((prev) => !prev);
          }
        }
      }}
    >
      {children}
      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.span
                  ref={tipRef}
                  id={tooltipId}
                  role="tooltip"
                  variants={POPOVER_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  style={{
                    position: "fixed",
                    top: coords?.top ?? -9999,
                    left: coords?.left ?? -9999,
                    visibility: coords ? "visible" : "hidden",
                  }}
                  className="pointer-events-none z-50 w-max max-w-[min(280px,calc(100vw-24px))] rounded-[12px] border border-border bg-popover px-2.5 py-1.5 text-[13px] font-medium text-popover-foreground shadow-md"
                >
                  {content}
                </motion.span>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </span>
  );
}
