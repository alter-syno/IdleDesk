"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { MOTION_DURATION, MOTION_EASE } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

export type AnimatedIconKind =
  | "alert"
  | "alert-triangle"
  | "arrow-left"
  | "arrow-right"
  | "bell"
  | "bell-off"
  | "calendar"
  | "check"
  | "check-circle"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "clock"
  | "close"
  | "code"
  | "copy"
  | "crop"
  | "dashboard"
  | "download"
  | "edit"
  | "external-link"
  | "eye"
  | "flame"
  | "image-plus"
  | "info"
  | "loader"
  | "lock"
  | "logout"
  | "menu"
  | "moon"
  | "panel-close"
  | "panel-open"
  | "play"
  | "plus"
  | "refresh"
  | "rotate-ccw"
  | "search"
  | "settings"
  | "sparkles"
  | "sun"
  | "trash"
  | "upload"
  | "user-check"
  | "zoom-in"
  | "zoom-out";

interface AnimatedIconProps {
  kind: AnimatedIconKind;
  active?: boolean;
  open?: boolean;
  className?: string;
}

export function AnimatedIcon({ kind, active = false, open = false, className }: AnimatedIconProps) {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const [triggerCount, setTriggerCount] = useState(0);
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const host =
      el.closest("button, a, [role='button'], [role='menuitem'], label, .group\\/timer") ?? el;

    const onEnter = () => {
      setEngaged(true);
      setTriggerCount((c) => c + 1);
    };
    const onLeave = () => {
      setEngaged(false);
    };
    const onDown = () => {
      setEngaged(true);
      setTriggerCount((c) => c + 1);
    };

    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("focusin", onEnter);
    host.addEventListener("focusout", onLeave);
    host.addEventListener("pointerdown", onDown);

    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("focusin", onEnter);
      host.removeEventListener("focusout", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  const played = triggerCount > 0 || active;
  const dur = reduced ? 0.14 : MOTION_DURATION.fast;
  const svgBase = {
    ref: svgRef,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    className: cn("shrink-0", className ?? "size-4"),
    initial: { opacity: 0.4 },
    whileInView: { opacity: 1 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: dur, ease: MOTION_EASE.out },
  };

  if (reduced) {
    return (
      <motion.svg
        key={`${kind}-${triggerCount}-${active}-${open}`}
        {...svgBase}
        initial={{ opacity: 0.6 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.14 }}
      >
        {renderReducedPaths(kind, active, open)}
      </motion.svg>
    );
  }

  switch (kind) {
    case "bell":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            key={triggerCount}
            style={{ transformBox: "fill-box", transformOrigin: "50% 10%" }}
            animate={played ? { rotate: [0, -16, 16, -10, 8, 0] } : { rotate: 0 }}
            transition={{ duration: 0.42, ease: MOTION_EASE.out }}
          >
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </motion.g>
        </motion.svg>
      );

    case "bell-off":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"
            animate={played ? { opacity: [0.6, 1] } : { opacity: 1 }}
          />
          <path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          <motion.path
            key={`slash-${triggerCount}`}
            d="m2 2 20 20"
            initial={{ pathLength: 0.2 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.24 }}
          />
        </motion.svg>
      );

    case "clock":
      return (
        <motion.svg {...svgBase}>
          <circle cx="12" cy="12" r="10" />
          <motion.path
            key={triggerCount}
            d="M12 6v6l4 2"
            style={{ transformBox: "view-box", transformOrigin: "50% 50%" }}
            animate={played ? { rotate: [0, 360] } : { rotate: 0 }}
            transition={{ duration: 0.48, ease: MOTION_EASE.out }}
          />
        </motion.svg>
      );

    case "eye":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            key={`${triggerCount}-${open}`}
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={played ? { scaleY: [1, 0.15, 1] } : { scaleY: 1 }}
            transition={{ duration: 0.24, ease: MOTION_EASE.out }}
          >
            {open ? (
              <>
                <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                <path d="m2 2 20 20" />
              </>
            ) : (
              <>
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </motion.g>
        </motion.svg>
      );

    case "arrow-right":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            key={triggerCount}
            animate={played ? { x: [0, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE.out }}
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </motion.g>
        </motion.svg>
      );

    case "arrow-left":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            key={triggerCount}
            animate={played ? { x: [0, -3, 0] } : { x: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE.out }}
          >
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </motion.g>
        </motion.svg>
      );

    case "chevron-down":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            d="m6 9 6 6 6-6"
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.2, ease: MOTION_EASE.out }}
          />
        </motion.svg>
      );

    case "chevron-left":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="m15 18-6-6 6-6"
            animate={played ? { x: [0, -2.5, 0] } : { x: 0 }}
            transition={{ duration: 0.2 }}
          />
        </motion.svg>
      );

    case "chevron-right":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="m9 18 6-6-6-6"
            animate={played ? { x: [0, 2.5, 0] } : { x: 0 }}
            transition={{ duration: 0.2 }}
          />
        </motion.svg>
      );

    case "external-link":
      return (
        <motion.svg {...svgBase}>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <motion.g
            key={triggerCount}
            animate={played ? { x: [0, 2, 0], y: [0, -2, 0] } : { x: 0, y: 0 }}
            transition={{ duration: 0.24 }}
          >
            <path d="M15 3h6v6" />
            <path d="M10 14 21 3" />
          </motion.g>
        </motion.svg>
      );

    case "lock":
      return (
        <motion.svg {...svgBase}>
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <motion.path
            key={triggerCount}
            d="M7 11V7a5 5 0 0 1 10 0v4"
            animate={played ? { y: [0, -2, 0] } : { y: 0 }}
            transition={{ duration: 0.28, ease: MOTION_EASE.out }}
          />
        </motion.svg>
      );

    case "logout":
      return (
        <motion.svg {...svgBase}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <motion.g
            key={triggerCount}
            animate={played ? { x: [0, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE.out }}
          >
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" x2="9" y1="12" y2="12" />
          </motion.g>
        </motion.svg>
      );

    case "refresh":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.45, ease: MOTION_EASE.out }}
        >
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </motion.svg>
      );

    case "rotate-ccw":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: -360 } : { rotate: 0 }}
          transition={{ duration: 0.42, ease: MOTION_EASE.out }}
        >
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </motion.svg>
      );

    case "trash":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "15% 85%" }}
            animate={engaged ? { rotate: -16, y: -1.5 } : { rotate: 0, y: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE.out }}
          >
            <path d="M3 6h18" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </motion.g>
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <line x1="10" x2="10" y1="11" y2="17" />
          <line x1="14" x2="14" y1="11" y2="17" />
        </motion.svg>
      );

    case "plus":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: 90 } : { rotate: 0 }}
          transition={{ duration: 0.22, ease: MOTION_EASE.out }}
        >
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </motion.svg>
      );

    case "sun":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: 45, scale: 1.08 } : { rotate: 0, scale: 1 }}
          transition={{ duration: 0.26, ease: MOTION_EASE.out }}
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </motion.svg>
      );

    case "moon":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: -18, scale: 1.08 } : { rotate: 0, scale: 1 }}
          transition={{ duration: 0.26, ease: MOTION_EASE.out }}
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </motion.svg>
      );

    case "flame":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"
            style={{ transformBox: "fill-box", transformOrigin: "50% 95%" }}
            animate={played ? { scaleY: [1, 1.14, 0.94, 1.06, 1] } : { scaleY: 1 }}
            transition={{ duration: 0.36, ease: MOTION_EASE.out }}
          />
        </motion.svg>
      );

    case "copy":
      return (
        <motion.svg {...svgBase}>
          {active ? (
            <motion.path
              key="copied-check"
              d="M20 6 9 17l-5-5"
              className="text-ready"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.22, ease: MOTION_EASE.out }}
            />
          ) : (
            <motion.g
              key={triggerCount}
              animate={played ? { x: [0, 1.5, 0], y: [0, -1.5, 0] } : { x: 0, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </motion.g>
          )}
        </motion.svg>
      );

    case "check":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="M20 6 9 17l-5-5"
            initial={{ pathLength: 0.2 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.22, ease: MOTION_EASE.out }}
          />
        </motion.svg>
      );

    case "loader":
      return (
        <motion.svg
          {...svgBase}
          animate={{ rotate: 360 }}
          transition={{ duration: 0.9, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
        >
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </motion.svg>
      );

    case "search":
      return (
        <motion.svg {...svgBase}>
          <motion.g
            key={triggerCount}
            animate={played ? { scale: [1, 1.1, 1] } : { scale: 1 }}
            transition={{ duration: 0.22 }}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </motion.g>
        </motion.svg>
      );

    case "settings":
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { rotate: 45 } : { rotate: 0 }}
          transition={{ duration: 0.26, ease: MOTION_EASE.out }}
        >
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </motion.svg>
      );

    case "play":
      return (
        <motion.svg {...svgBase}>
          <motion.polygon
            key={triggerCount}
            points="6 3 20 12 6 21 6 3"
            animate={played ? { x: [0, 2, 0] } : { x: 0 }}
            transition={{ duration: 0.22 }}
          />
        </motion.svg>
      );

    case "edit":
      return (
        <motion.svg {...svgBase}>
          <motion.path
            key={triggerCount}
            d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
            animate={played ? { rotate: [0, -8, 0] } : { rotate: 0 }}
            transition={{ duration: 0.24 }}
          />
        </motion.svg>
      );

    case "upload":
      return (
        <motion.svg {...svgBase}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <motion.g
            key={triggerCount}
            animate={played ? { y: [0, -2.5, 0] } : { y: 0 }}
            transition={{ duration: 0.26 }}
          >
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" x2="12" y1="3" y2="15" />
          </motion.g>
        </motion.svg>
      );

    case "download":
      return (
        <motion.svg {...svgBase}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <motion.g
            key={triggerCount}
            animate={played ? { y: [0, 2.5, 0] } : { y: 0 }}
            transition={{ duration: 0.26 }}
          >
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" x2="12" y1="15" y2="3" />
          </motion.g>
        </motion.svg>
      );

    default:
      return (
        <motion.svg
          {...svgBase}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={engaged ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          {renderReducedPaths(kind, active, open)}
        </motion.svg>
      );
  }
}

function renderReducedPaths(kind: AnimatedIconKind, active: boolean, open: boolean) {
  switch (kind) {
    case "bell":
      return (
        <>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </>
      );
    case "bell-off":
      return (
        <>
          <path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" />
          <path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          <path d="m2 2 20 20" />
        </>
      );
    case "clock":
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </>
      );
    case "eye":
      return open ? (
        <>
          <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
          <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
          <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
          <path d="m2 2 20 20" />
        </>
      ) : (
        <>
          <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
    case "arrow-right":
      return (
        <>
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </>
      );
    case "arrow-left":
      return (
        <>
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </>
      );
    case "chevron-down":
      return <path d="m6 9 6 6 6-6" />;
    case "chevron-left":
      return <path d="m15 18-6-6 6-6" />;
    case "chevron-right":
      return <path d="m9 18 6-6-6-6" />;
    case "external-link":
      return (
        <>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <path d="M15 3h6v6" />
          <path d="M10 14 21 3" />
        </>
      );
    case "lock":
      return (
        <>
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </>
      );
    case "logout":
      return (
        <>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" x2="9" y1="12" y2="12" />
        </>
      );
    case "refresh":
      return (
        <>
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </>
      );
    case "rotate-ccw":
      return (
        <>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </>
      );
    case "trash":
      return (
        <>
          <path d="M3 6h18" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <line x1="10" x2="10" y1="11" y2="17" />
          <line x1="14" x2="14" y1="11" y2="17" />
        </>
      );
    case "plus":
      return (
        <>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </>
      );
    case "sun":
      return (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </>
      );
    case "moon":
      return <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />;
    case "flame":
      return (
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      );
    case "copy":
      return active ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </>
      );
    case "check":
      return <path d="M20 6 9 17l-5-5" />;
    case "loader":
      return <path d="M21 12a9 9 0 1 1-6.219-8.56" />;
    case "search":
      return (
        <>
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </>
      );
    case "settings":
      return (
        <>
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
    case "play":
      return <polygon points="6 3 20 12 6 21 6 3" />;
    case "edit":
      return (
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      );
    case "upload":
      return (
        <>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" x2="12" y1="3" y2="15" />
        </>
      );
    case "download":
      return (
        <>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" x2="12" y1="15" y2="3" />
        </>
      );
    case "dashboard":
      return (
        <>
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </>
      );
    case "code":
      return (
        <>
          <path d="m18 16 4-4-4-4" />
          <path d="m6 8-4 4 4 4" />
          <path d="m14.5 4-5 16" />
        </>
      );
    case "menu":
      return (
        <>
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="18" y2="18" />
        </>
      );
    case "close":
      return (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      );
    case "info":
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </>
      );
    case "calendar":
      return (
        <>
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
        </>
      );
    case "alert":
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" x2="12" y1="8" y2="12" />
          <line x1="12" x2="12.01" y1="16" y2="16" />
        </>
      );
    case "alert-triangle":
      return (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      );
    case "check-circle":
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </>
      );
    case "sparkles":
      return (
        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
      );
    case "user-check":
      return (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <polyline points="16 11 18 13 22 9" />
        </>
      );
    case "panel-close":
      return (
        <>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 3v18" />
          <path d="m16 15-3-3 3-3" />
        </>
      );
    case "panel-open":
      return (
        <>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 3v18" />
          <path d="m14 9 3 3-3 3" />
        </>
      );
    case "crop":
      return (
        <>
          <path d="M6 2v14a2 2 0 0 0 2 2h14" />
          <path d="M18 22V8a2 2 0 0 0-2-2H2" />
        </>
      );
    case "image-plus":
      return (
        <>
          <path d="M16 5h6" />
          <path d="M19 2v6" />
          <path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
          <circle cx="9" cy="9" r="2" />
        </>
      );
    case "zoom-in":
      return (
        <>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" x2="16.65" y1="21" y2="16.65" />
          <line x1="11" x2="11" y1="8" y2="14" />
          <line x1="8" x2="14" y1="11" y2="11" />
        </>
      );
    case "zoom-out":
      return (
        <>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" x2="16.65" y1="21" y2="16.65" />
          <line x1="8" x2="14" y1="11" y2="11" />
        </>
      );
  }
}
