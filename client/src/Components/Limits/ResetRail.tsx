"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ResetReadyPulse, SlidingIndicator } from "@/Components/Motion/MotionPrimitives";
import { RollingNumber } from "@/Components/Motion/RollingNumber";
import { Badge } from "@/Components/Ui/Badge";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/Lib/Motion";
import {
  formatCountdownNoSeconds,
  formatLimitTypeLabel,
  formatLocalDateTime,
} from "@/Lib/Limits/Format";
import type { Agent, Limit, LimitType, Preferences } from "@/Types/Contract";

export interface RailTarget {
  agent: Agent;
  limit: Limit;
}

interface ResetRailProps {
  agents: Agent[];
  nowMs: number;
  timezone: string;
  soonMinutes: Preferences["soonMinutes"];
  viewMode?: "FIVE_HOUR" | "WEEKLY";
  onViewModeChange?: (mode: "FIVE_HOUR" | "WEEKLY") => void;
  selectedLimitId?: string | null;
  onSelectLimit?: (target: RailTarget) => void;
  title?: string;
}

const WINDOW_DURATION_MS: Record<"FIVE_HOUR" | "WEEKLY", number> = {
  FIVE_HOUR: 5 * 60 * 60 * 1000,
  WEEKLY: 7 * 24 * 60 * 60 * 1000,
};

function getUrgencyTone(remainingMs: number) {
  if (remainingMs <= 30 * 60 * 1000) {
    return {
      barClass: "bg-soon/20 border-r-2 border-soon text-foreground",
      lineClass: "bg-soon",
      textClass: "text-soon",
    };
  }
  return {
    barClass: "bg-primary/20 border-r-2 border-primary text-foreground",
    lineClass: "bg-primary",
    textClass: "text-primary",
  };
}

export function ResetRail({
  agents,
  nowMs,
  timezone,
  viewMode: controlledViewMode,
  onViewModeChange,
  selectedLimitId,
  onSelectLimit,
  title = "Reset rail",
}: ResetRailProps) {
  const [internalViewMode, setInternalViewMode] = useState<"FIVE_HOUR" | "WEEKLY">("FIVE_HOUR");
  const viewMode = controlledViewMode ?? internalViewMode;
  const setViewMode = (mode: "FIVE_HOUR" | "WEEKLY") => {
    setInternalViewMode(mode);
    onViewModeChange?.(mode);
  };
  const railId = useId();
  const reduced = useReducedMotion();

  const spanMs = WINDOW_DURATION_MS[viewMode];
  const windowEndMs = nowMs + spanMs;

  const lanes = useMemo(() => {
    const matchesType = (t: LimitType) =>
      viewMode === "FIVE_HOUR" ? t === "FIVE_HOUR" : t === "WEEKLY" || t === "MONTHLY";

    return agents
      .map((agent) => ({
        agent,
        limits: agent.limits.filter((l) => matchesType(l.type)),
      }))
      .filter((lane) => lane.limits.length > 0);
  }, [agents, viewMode]);

  const ticks = useMemo(() => {
    if (viewMode === "FIVE_HOUR") {
      return [0, 1, 2, 3, 4, 5].map((h) => ({
        label: h === 0 ? "Now" : `+${h}h`,
        pct: (h / 5) * 100,
      }));
    }
    return [0, 1, 2, 3, 4, 5, 6, 7].map((d) => ({
      label: d === 0 ? "Now" : `+${d}d`,
      pct: (d / 7) * 100,
    }));
  }, [viewMode]);

  return (
    <section
      aria-label={title}
      className="rounded-[20px] border border-border bg-card p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>
          <Tooltip content="Horizontal timeline showing active windows from Now until reset. Click any bar to edit, reset, or toggle alerts.">
            <span className="text-[13px] text-muted-foreground underline decoration-dotted cursor-help">
              How it works
            </span>
          </Tooltip>
        </div>
        <div className="inline-flex rounded-[12px] border border-border bg-secondary p-0.5">
          {(["FIVE_HOUR", "WEEKLY"] as const).map((mode) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`relative rounded-[10px] px-2.5 py-1 text-[13px] font-medium transition-colors active:scale-[0.97] ${
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active ? (
                  <SlidingIndicator
                    layoutId={`rail-mode-${railId}`}
                    className="bg-primary rounded-[10px]"
                  />
                ) : null}
                <span className="relative z-10">{mode === "FIVE_HOUR" ? "5-hour" : "Weekly"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {lanes.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-border bg-secondary/40 px-4 py-6 text-center text-[13px] text-muted-foreground">
          No {viewMode === "FIVE_HOUR" ? "5-hour" : "weekly/monthly"} timers tracked yet.
        </div>
      ) : (
        <>
          <div className="hidden md:block space-y-3">
            <div className="grid grid-cols-[160px_1fr] items-center gap-3">
              <div className="text-[13px] font-medium text-muted-foreground">Agent</div>
              <div className="relative h-5">
                {ticks.map((tick) => (
                  <span
                    key={tick.label}
                    style={{ left: `${tick.pct}%` }}
                    className="absolute -translate-x-1/2 text-[13px] tabular-nums text-muted-foreground first:translate-x-0 last:-translate-x-full"
                  >
                    {tick.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative space-y-2.5">
              {lanes.map(({ agent, limits }) => {
                const anyReady = limits.some((l) => {
                  const ms = l.nextResetAt ? new Date(l.nextResetAt).getTime() : null;
                  return l.status === "READY" || !ms || ms <= nowMs;
                });
                return (
                  <div key={agent.id} className="grid grid-cols-[160px_1fr] items-start gap-3">
                    <div className="flex min-w-0 items-center gap-2 pt-2">
                      <ResetReadyPulse ready={anyReady}>
                        <AgentLogo
                          name={agent.name}
                          logoUrl={agent.logoUrl}
                          presetKey={agent.presetKey}
                          size="sm"
                        />
                      </ResetReadyPulse>
                      <span className="truncate text-[14px] font-medium">{agent.name}</span>
                    </div>

                    <div className="space-y-1.5">
                      {limits.map((limit) => {
                        const resetMs = limit.nextResetAt
                          ? new Date(limit.nextResetAt).getTime()
                          : null;
                        const isReady = limit.status === "READY" || !resetMs || resetMs <= nowMs;

                        if (isReady) {
                          const blockedByHigherCap =
                            limit.type === "FIVE_HOUR"
                              ? agent.limits.find(
                                  (other) =>
                                    (other.type === "WEEKLY" || other.type === "MONTHLY") &&
                                    other.status === "COOLING" &&
                                    other.nextResetAt &&
                                    new Date(other.nextResetAt).getTime() > nowMs
                                )
                              : undefined;
                          return (
                            <div
                              key={limit.id}
                              className="relative h-10 rounded-[12px] border border-border bg-secondary/70 overflow-hidden"
                            >
                              <div
                                aria-hidden="true"
                                className={`absolute top-0 bottom-0 left-0 z-10 w-0.5 ${
                                  blockedByHigherCap ? "bg-soon" : "bg-primary"
                                }`}
                              />
                              <AnimatePresence mode="wait" initial={false}>
                                <motion.button
                                  key={`${limit.id}-ready`}
                                  type="button"
                                  initial={reduced ? false : { opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={reduced ? undefined : { opacity: 0 }}
                                  transition={{ duration: MOTION_DURATION.fast }}
                                  onClick={() => onSelectLimit?.({ agent, limit })}
                                  className="flex h-full w-full items-center justify-between px-3 text-left text-[13px] transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  <span className="truncate font-medium text-foreground">
                                    {blockedByHigherCap
                                      ? `${limit.scope} · Blocked by ${formatLimitTypeLabel(
                                          blockedByHigherCap.type
                                        )}`
                                      : `${limit.scope} · Ready`}
                                  </span>
                                  <span
                                    className={`shrink-0 font-medium ${
                                      blockedByHigherCap ? "text-soon" : "text-ready"
                                    }`}
                                  >
                                    {blockedByHigherCap ? "Not available" : "Available now"}
                                  </span>
                                </motion.button>
                              </AnimatePresence>
                            </div>
                          );
                        }

                        const clampedEnd = Math.min(resetMs, windowEndMs);
                        const remainingMs = clampedEnd - nowMs;
                        const widthPct = Math.max(8, Math.min(100, (remainingMs / spanMs) * 100));
                        const { barClass, lineClass } = getUrgencyTone(remainingMs);

                        return (
                          <div
                            key={limit.id}
                            className="relative h-10 rounded-[12px] border border-border bg-secondary/70 overflow-hidden"
                          >
                            <div
                              aria-hidden="true"
                              className={`absolute top-0 bottom-0 left-0 z-10 w-0.5 ${lineClass}`}
                            />
                            <Tooltip
                              content={`${agent.name} (${limit.scope}) resets ${formatLocalDateTime(
                                limit.nextResetAt,
                                timezone
                              )}`}
                            >
                              <motion.button
                                key={`${limit.id}-cooling`}
                                type="button"
                                onClick={() => onSelectLimit?.({ agent, limit })}
                                initial={reduced ? false : { scaleX: 0, opacity: 0.7 }}
                                animate={{ scaleX: 1, opacity: 1 }}
                                exit={reduced ? undefined : { opacity: 0 }}
                                transition={
                                  reduced
                                    ? { duration: 0 }
                                    : {
                                        scaleX: MOTION_SPRING.gentle,
                                        opacity: {
                                          duration: MOTION_DURATION.fast,
                                          ease: MOTION_EASE.out,
                                        },
                                      }
                                }
                                style={{ width: `${widthPct}%`, transformOrigin: "left center" }}
                                className={`absolute inset-y-0 left-0 flex items-center justify-between gap-2 px-3 text-left text-[13px] transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${barClass} ${
                                  selectedLimitId === limit.id
                                    ? "ring-1 ring-inset ring-primary"
                                    : ""
                                }`}
                              >
                                <span className="truncate font-medium">
                                  {limit.scope} ·{" "}
                                  <span className="font-normal text-muted-foreground">
                                    {formatLocalDateTime(limit.nextResetAt, timezone)}
                                  </span>
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums">
                                  <RollingNumber
                                    text={formatCountdownNoSeconds(limit.nextResetAt, nowMs)}
                                  />
                                </span>
                              </motion.button>
                            </Tooltip>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 md:hidden">
            {lanes.map(({ agent, limits }) =>
              limits.map((limit) => {
                const resetMs = limit.nextResetAt ? new Date(limit.nextResetAt).getTime() : null;
                const isReady = limit.status === "READY" || !resetMs || resetMs <= nowMs;
                const blockedByHigherCap =
                  isReady && limit.type === "FIVE_HOUR"
                    ? agent.limits.some(
                        (other) =>
                          (other.type === "WEEKLY" || other.type === "MONTHLY") &&
                          other.status === "COOLING" &&
                          other.nextResetAt &&
                          new Date(other.nextResetAt).getTime() > nowMs
                      )
                    : false;
                const { textClass } = !isReady
                  ? getUrgencyTone(Math.min(resetMs, windowEndMs) - nowMs)
                  : { textClass: blockedByHigherCap ? "text-soon" : "text-ready" };
                const marqueeText = `${limit.scope} · ${formatLimitTypeLabel(limit.type)}`;

                return (
                  <button
                    key={limit.id}
                    type="button"
                    onClick={() => onSelectLimit?.({ agent, limit })}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-[12px] border px-3 py-2.5 text-left transition-colors hover:bg-secondary ${
                      selectedLimitId === limit.id
                        ? "border-primary bg-primary/10"
                        : "border-border bg-secondary/50"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <AgentLogo
                        name={agent.name}
                        logoUrl={agent.logoUrl}
                        presetKey={agent.presetKey}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {agent.name}
                        </p>
                        <div
                          className="relative w-full overflow-hidden"
                          style={{
                            maskImage:
                              "linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent)",
                            WebkitMaskImage:
                              "linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent)",
                          }}
                        >
                          <div
                            className={
                              reduced
                                ? "truncate text-[12px] text-muted-foreground"
                                : "animate-idledesk-marquee flex w-max gap-6 text-[12px] text-muted-foreground"
                            }
                          >
                            <span className="whitespace-nowrap">{marqueeText}</span>
                            {!reduced ? (
                              <span aria-hidden="true" className="whitespace-nowrap">
                                {marqueeText}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                    {blockedByHigherCap ? (
                      <Badge variant="soon" className="h-5 shrink-0 px-1.5 text-[11px]">
                        Not available
                      </Badge>
                    ) : isReady ? (
                      <Badge variant="ready" className="h-5 shrink-0 px-1.5 text-[11px]">
                        Ready
                      </Badge>
                    ) : (
                      <span
                        className={`shrink-0 font-mono text-[12px] font-semibold tabular-nums whitespace-nowrap ${textClass}`}
                      >
                        <RollingNumber
                          text={formatCountdownNoSeconds(limit.nextResetAt, nowMs)}
                        />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </section>
  );
}
