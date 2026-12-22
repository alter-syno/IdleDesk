import type { Transition, Variants } from "motion/react";

export const MOTION_DURATION = {
  instant: 0.12,
  fast: 0.16,
  normal: 0.22,
  page: 0.24,
  slow: 0.34,
  pulse: 0.55,
} as const;

export const MOTION_EASE = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.4, 0, 0.2, 1] as const,
} as const;

export const MOTION_SPRING = {
  snappy: { type: "spring", stiffness: 520, damping: 36, mass: 0.7 } satisfies Transition,
  gentle: { type: "spring", stiffness: 400, damping: 32, mass: 0.85 } satisfies Transition,
} as const;

export const PAGE_VARIANTS: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.page, ease: MOTION_EASE.out },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut },
  },
};

export const LIST_CONTAINER_VARIANTS: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.02,
    },
  },
};

export const LIST_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE.out },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut },
  },
};

export const POPOVER_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.96 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: MOTION_DURATION.instant, ease: MOTION_EASE.out },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: MOTION_DURATION.instant, ease: MOTION_EASE.inOut },
  },
};

export const DIALOG_OVERLAY_VARIANTS: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: MOTION_DURATION.fast } },
  exit: { opacity: 0, transition: { duration: MOTION_DURATION.instant } },
};

export const DIALOG_CONTENT_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE.out },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 6,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut },
  },
};
