"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MOTION_EASE } from "@/Lib/Motion";

const ROUTE_ORDER: Record<string, number> = {
  "/sign-in": 0,
  "/sign-up": 1,
  "/forgot-password": 1,
  "/reset-password": 2,
  "/verify-email": 2,
};

export function AuthFormTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/sign-in";
  const reduced = useReducedMotion();
  const [navState, setNavState] = useState<{ prev: string; dir: 1 | -1 }>({
    prev: pathname,
    dir: 1,
  });

  if (navState.prev !== pathname) {
    const prevIdx = ROUTE_ORDER[navState.prev] ?? 0;
    const nextIdx = ROUTE_ORDER[pathname] ?? 0;
    setNavState({ prev: pathname, dir: nextIdx >= prevIdx ? 1 : -1 });
  }

  useEffect(() => {
    const onPopState = () => {
      setNavState((s) => ({ ...s, dir: -1 }));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const dir = navState.dir;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        layout={!reduced}
        initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir * 24 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir * -24 }}
        transition={{ duration: reduced ? 0.14 : 0.24, ease: MOTION_EASE.out }}
        className="w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
