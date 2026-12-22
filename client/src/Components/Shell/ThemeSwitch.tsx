"use client";

import { Moon, Sun } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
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

  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={() => setTheme(isDark ? "light" : "dark")}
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
        <Sun className="size-3.5" />
      </span>
      <span
        className={cn(
          "relative z-10 inline-flex size-6 items-center justify-center transition-colors",
          isDark ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <Moon className="size-3.5" />
      </span>
    </button>
  );
}
