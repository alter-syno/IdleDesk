"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore, type MouseEvent } from "react";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { MOTION_SPRING } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

const emptySubscribe = () => () => {};

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const reduced = useReducedMotion();

  const isDark = mounted && resolvedTheme === "dark";

  function handleToggle(event: MouseEvent<HTMLButtonElement>) {
    const nextTheme = isDark ? "light" : "dark";
    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { ready: Promise<void> };
    };

    if (!reduced && typeof doc.startViewTransition === "function") {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => {
        setTheme(nextTheme);
      });
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
            },
            {
              duration: 280,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {});
      return;
    }

    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={handleToggle}
      className="relative inline-grid h-8 w-[56px] grid-cols-2 items-center rounded-full border border-border bg-secondary p-[3px] transition-[transform,colors] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <motion.span
        aria-hidden="true"
        animate={{ x: isDark ? 24 : 0 }}
        initial={false}
        transition={reduced ? { duration: 0 } : MOTION_SPRING.snappy}
        className="pointer-events-none absolute top-[3px] left-[3px] size-6 rounded-full border border-border bg-background"
      />
      <span
        className={cn(
          "relative z-10 inline-flex size-6 items-center justify-center transition-colors",
          !isDark ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <AnimatedIcon kind="sun" active={!isDark} className="size-3.5" />
      </span>
      <span
        className={cn(
          "relative z-10 inline-flex size-6 items-center justify-center transition-colors",
          isDark ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <AnimatedIcon kind="moon" active={isDark} className="size-3.5" />
      </span>
    </button>
  );
}
