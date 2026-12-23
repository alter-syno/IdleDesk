"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { RollingNumber } from "@/Components/Motion/RollingNumber";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import type { DialAgentRing } from "@/Components/Shell/ResetDialCanvas";
import { Button } from "@/Components/Ui/Button";
import { formatCountdown, formatLimitTypeLabel, formatLocalDateTime } from "@/Lib/Limits/Format";
import { cn } from "@/Lib/Utils";
import type { Agent, Limit } from "@/Types/Contract";

const ResetDialCanvas = dynamic(() => import("@/Components/Shell/ResetDialCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="size-28 animate-pulse rounded-full border-4 border-primary/25 border-t-primary" />
    </div>
  ),
});

interface DemoAgent {
  id: string;
  name: string;
  presetKey: string;
  windowLabel: string;
  totalSeconds: number;
  initialRemaining: number;
  color: string;
}

const DEMO_AGENTS: DemoAgent[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    presetKey: "claude-code",
    windowLabel: "5-hour rolling window",
    totalSeconds: 5 * 3600,
    initialRemaining: 3 * 3600 + 42 * 60,
    color: "#2452f5",
  },
  {
    id: "cursor",
    name: "Cursor",
    presetKey: "cursor",
    windowLabel: "Monthly Pro reset",
    totalSeconds: 30 * 24 * 3600,
    initialRemaining: 11 * 24 * 3600 + 6 * 3600,
    color: "#3b82f6",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    presetKey: "antigravity",
    windowLabel: "5-hour Gemini window",
    totalSeconds: 5 * 3600,
    initialRemaining: 54 * 60 + 18,
    color: "#60a5fa",
  },
];

function formatDuration(seconds: number): string {
  if (seconds <= 0) return "Ready now";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

class DialErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch() {}
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function SvgArcFallback({
  rings,
  selectedId,
  onSelect,
  formProgress,
  formStatus,
  dimEmpty = false,
}: {
  rings: DialAgentRing[];
  selectedId: string;
  onSelect: (id: string) => void;
  formProgress: number;
  formStatus: "idle" | "error" | "success";
  dimEmpty?: boolean;
}) {
  const radii = [74, 56, 38, 22];
  const arcLen = (r: number) => 2 * Math.PI * r * 0.83;
  const statusStroke =
    formStatus === "error" ? "#ef4444" : formStatus === "success" ? "#16a34a" : "#2452f5";

  return (
    <svg
      viewBox="0 0 240 240"
      className={cn("h-full w-full max-h-[280px] select-none", dimEmpty && "opacity-35")}
      role="img"
      aria-label="IdleDesk reset dial"
    >
      <circle
        cx="120"
        cy="102"
        r="90"
        fill="none"
        stroke={statusStroke}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${arcLen(90) * (formStatus === "success" ? 1 : Math.max(0.08, formProgress))} ${2 * Math.PI * 90}`}
        transform="rotate(-12 120 102)"
        opacity={0.75}
      />
      {rings.map((ring, idx) => {
        const r = radii[idx] ?? 22;
        const maxDash = arcLen(r);
        const circ = 2 * Math.PI * r;
        const filled = maxDash * Math.max(0.04, Math.min(1, ring.remainingRatio));
        const active = ring.id === selectedId;
        return (
          <g key={ring.id} onClick={() => onSelect(ring.id)} className="cursor-pointer">
            <circle
              cx="120"
              cy="102"
              r={r}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeWidth={active ? 9 : 7.5}
              strokeLinecap="round"
              strokeDasharray={`${maxDash} ${circ}`}
              transform="rotate(-12 120 102)"
            />
            <circle
              cx="120"
              cy="102"
              r={r}
              fill="none"
              stroke={
                formStatus === "error" && active ? "#ef4444" : active ? "#2452f5" : ring.color
              }
              strokeWidth={active ? 10 : 8}
              strokeLinecap="round"
              strokeDasharray={`${filled} ${circ}`}
              transform="rotate(-12 120 102)"
            />
          </g>
        );
      })}
      <line
        x1="56"
        y1="214"
        x2="184"
        y2="214"
        stroke={statusStroke}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface ResetDialProps {
  compact?: boolean;
  mode?: "auth" | "dashboard";
  agents?: Agent[];
  nowMs?: number;
  timezone?: string;
  selectedId?: string | null;
  onSelect?: (limitId: string) => void;
}

const DASHBOARD_COLORS = ["#2452f5", "#3b82f6", "#60a5fa", "#5bb8ff"];

export function ResetDial({
  compact = false,
  mode = "auth",
  agents = [],
  nowMs = 0,
  timezone = "UTC",
  selectedId: controlledSelectedId,
  onSelect: onSelectExternal,
}: ResetDialProps) {
  const { resolvedTheme } = useTheme();
  const { progress: formProgress, status: formStatus } = useAuthDial();
  const containerRef = useRef<HTMLDivElement>(null);

  const [internalSelectedId, setInternalSelectedId] = useState<string>("claude-code");
  const selectedId =
    controlledSelectedId !== undefined ? (controlledSelectedId ?? "") : internalSelectedId;
  const setSelectedId = (nextId: string) => {
    setInternalSelectedId(nextId);
    onSelectExternal?.(nextId);
  };
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(DEMO_AGENTS.map((agent) => [agent.id, agent.initialRemaining]))
  );
  const [activeCooldowns, setActiveCooldowns] = useState<Record<string, boolean>>({});
  const [webglSupported, setWebglSupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener("change", onChange);

    const onVis = () => setTabHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);

    queueMicrotask(() => {
      setReducedMotion(media.matches);
      setTabHidden(document.visibilityState === "hidden");
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        setWebglSupported(Boolean(gl));
      } catch {
        setWebglSupported(false);
      }
    });

    return () => {
      media.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mode === "dashboard") return;
    const timer = window.setInterval(() => {
      setRemainingMap((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        for (const agent of DEMO_AGENTS) {
          const cur = prev[agent.id] ?? 0;
          if (cur > 0) {
            next[agent.id] = cur - 1;
            changed = true;
          } else {
            next[agent.id] = 0;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode]);

  const activeDashboardTimers = useMemo(() => {
    if (mode !== "dashboard") return [] as Array<{ agent: Agent; limit: Limit; resetMs: number }>;
    const list: Array<{ agent: Agent; limit: Limit; resetMs: number }> = [];
    for (const agent of agents) {
      for (const limit of agent.limits) {
        if (limit.status === "COOLING" && limit.nextResetAt) {
          const resetMs = new Date(limit.nextResetAt).getTime();
          if (resetMs > nowMs) {
            list.push({ agent, limit, resetMs });
          }
        }
      }
    }
    list.sort((a, b) => a.resetMs - b.resetMs);
    return list;
  }, [mode, agents, nowMs]);

  const topDashboardTimers = activeDashboardTimers.slice(0, 4);
  const extraCount = Math.max(0, activeDashboardTimers.length - 4);

  const rings: DialAgentRing[] = useMemo(() => {
    if (mode === "dashboard") {
      if (topDashboardTimers.length === 0) {
        return [{ id: "empty", name: "No active timers", remainingRatio: 0.1, color: "#5f6470" }];
      }
      return topDashboardTimers.map((entry, idx) => {
        const spanMs =
          entry.limit.type === "FIVE_HOUR"
            ? 5 * 3600 * 1000
            : entry.limit.type === "WEEKLY"
              ? 7 * 24 * 3600 * 1000
              : 30 * 24 * 3600 * 1000;
        const remainingMs = Math.max(0, entry.resetMs - nowMs);
        return {
          id: entry.limit.id,
          name: `${entry.agent.name} · ${entry.limit.scope}`,
          remainingRatio: Math.max(0.05, Math.min(1, remainingMs / spanMs)),
          color: DASHBOARD_COLORS[idx] ?? "#2452f5",
        };
      });
    }

    return DEMO_AGENTS.map((agent) => {
      const rem = remainingMap[agent.id] ?? 0;
      const elapsedRatio = Math.max(0.06, 1 - rem / agent.totalSeconds);
      return {
        id: agent.id,
        name: agent.name,
        remainingRatio: activeCooldowns[agent.id]
          ? Math.max(0.06, rem / agent.totalSeconds)
          : elapsedRatio,
        color: agent.color,
      };
    });
  }, [mode, topDashboardTimers, nowMs, remainingMap, activeCooldowns]);

  const use3D = webglSupported && !reducedMotion;
  const paused = !isVisible || tabHidden;

  if (mode === "dashboard") {
    const inspected =
      topDashboardTimers.find((t) => t.limit.id === selectedId) ?? topDashboardTimers[0] ?? null;

    const fallbackSvg = (
      <SvgArcFallback
        rings={rings}
        selectedId={inspected?.limit.id ?? "empty"}
        onSelect={(id) => {
          if (id === "empty") return;
          setSelectedId(id);
        }}
        formProgress={topDashboardTimers.length > 0 ? 1 : 0.12}
        formStatus="idle"
        dimEmpty={topDashboardTimers.length === 0}
      />
    );

    return (
      <div
        ref={containerRef}
        className="flex flex-col items-center gap-2.5 text-center"
        aria-label="Live reset dial"
      >
        <div className="touch-pan-y h-[160px] w-[160px] sm:h-[200px] sm:w-[200px] lg:h-[240px] lg:w-[240px]">
          {use3D && topDashboardTimers.length > 0 ? (
            <DialErrorBoundary fallback={fallbackSvg}>
              <ResetDialCanvas
                rings={rings}
                selectedId={inspected?.limit.id ?? ""}
                onSelect={(id) => {
                  setSelectedId(id);
                }}
                formProgress={1}
                formStatus="idle"
                paused={paused}
                isDark={resolvedTheme === "dark"}
                springBack
              />
            </DialErrorBoundary>
          ) : (
            fallbackSvg
          )}
        </div>

        {inspected ? (
          <div className="space-y-1.5">
            <div>
              <p className="text-[12px] font-medium text-foreground">
                {inspected.agent.name} · {inspected.limit.scope} (
                {formatLimitTypeLabel(inspected.limit.type)})
              </p>
              <p className="font-mono text-[14px] font-semibold tabular-nums text-primary">
                <RollingNumber text={formatCountdown(inspected.limit.nextResetAt, nowMs)} />
              </p>
              <p className="text-[11px] text-muted-foreground">
                Resets {formatLocalDateTime(inspected.limit.nextResetAt, timezone)}
                {extraCount > 0 ? ` · +${extraCount} more` : ""}
              </p>
            </div>

            {topDashboardTimers.length > 1 ? (
              <div
                className="flex flex-wrap items-center justify-center gap-1"
                role="group"
                aria-label="Active dial rings"
              >
                {topDashboardTimers.map((entry, idx) => {
                  const isSel = entry.limit.id === inspected.limit.id;
                  return (
                    <button
                      key={entry.limit.id}
                      type="button"
                      onClick={() => setSelectedId(entry.limit.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isSel
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: DASHBOARD_COLORS[idx] ?? "#2452f5" }}
                      />
                      <span className="max-w-[80px] truncate">{entry.agent.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-[12px] text-muted-foreground">No active timers</p>
            <Link
              href="/agents/new"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <AnimatedIcon kind="plus" className="size-3" />
              Add timer
            </Link>
          </div>
        )}
      </div>
    );
  }

  const selectedAgent = DEMO_AGENTS.find((a) => a.id === selectedId) ?? DEMO_AGENTS[0];
  const selectedRemaining = remainingMap[selectedAgent.id] ?? 0;

  function handleHitLimit() {
    setRemainingMap((prev) => ({
      ...prev,
      [selectedAgent.id]: selectedAgent.totalSeconds,
    }));
    setActiveCooldowns((prev) => ({ ...prev, [selectedAgent.id]: true }));
  }

  function handleResetDemo() {
    setRemainingMap(
      Object.fromEntries(DEMO_AGENTS.map((agent) => [agent.id, agent.initialRemaining]))
    );
    setActiveCooldowns({});
  }

  const fallbackSvg = (
    <SvgArcFallback
      rings={rings}
      selectedId={selectedId}
      onSelect={setSelectedId}
      formProgress={formProgress}
      formStatus={formStatus}
    />
  );

  if (compact) {
    return (
      <div
        ref={containerRef}
        className="w-full border-b border-border bg-secondary/40 px-4 py-2.5"
        aria-label="Interactive reset dial demo"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-12 w-12 shrink-0">
              {use3D ? (
                <DialErrorBoundary fallback={fallbackSvg}>
                  <ResetDialCanvas
                    rings={rings}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    formProgress={formProgress}
                    formStatus={formStatus}
                    paused={paused}
                    isDark={resolvedTheme === "dark"}
                  />
                </DialErrorBoundary>
              ) : (
                fallbackSvg
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Demo
                </span>
                <p className="truncate text-[12px] font-medium text-foreground">
                  {selectedAgent.name}
                </p>
              </div>
              <p className="font-mono text-[13px] font-semibold tabular-nums text-foreground">
                <RollingNumber text={formatDuration(selectedRemaining)} />
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {DEMO_AGENTS.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                aria-label={`Inspect ${agent.name} demo window`}
                className={cn(
                  "rounded-full border p-1 transition-colors",
                  selectedId === agent.id
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background"
                )}
              >
                <AgentLogo name={agent.name} logoUrl={null} presetKey={agent.presetKey} size="sm" />
              </button>
            ))}
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={handleHitLimit}
              className="h-7 gap-1 rounded-[8px] px-2 text-[11px]"
            >
              <AnimatedIcon kind="flame" className="size-3 text-soon" />
              Hit
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex h-full min-h-0 w-full flex-col justify-between gap-4 overflow-hidden bg-secondary/35 p-6 xl:p-8"
      aria-label="Interactive reset dial demo"
    >
      <div className="mx-auto flex w-full max-w-[720px] shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            Demo
          </span>
          <span className="text-[13px] text-muted-foreground">
            Drag to rotate · Click a ring to inspect
          </span>
        </div>
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <AnimatedIcon kind="rotate-ccw" className="size-3" />
          Reset demo
        </button>
      </div>

      <div className="relative flex min-h-[240px] w-full flex-1 items-center justify-center">
        {use3D ? (
          <DialErrorBoundary fallback={fallbackSvg}>
            <ResetDialCanvas
              rings={rings}
              selectedId={selectedId}
              onSelect={setSelectedId}
              formProgress={formProgress}
              formStatus={formStatus}
              paused={paused}
              isDark={resolvedTheme === "dark"}
            />
          </DialErrorBoundary>
        ) : (
          <div className="flex h-full w-full items-center justify-center">{fallbackSvg}</div>
        )}
      </div>

      <div className="mx-auto w-full max-w-[720px] shrink-0 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {DEMO_AGENTS.map((agent) => {
            const active = agent.id === selectedId;
            const rem = remainingMap[agent.id] ?? 0;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-[12px] border p-2.5 text-left transition-colors",
                  active
                    ? "border-primary bg-background"
                    : "border-border bg-background/60 hover:bg-background"
                )}
              >
                <AgentLogo name={agent.name} logoUrl={null} presetKey={agent.presetKey} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">{agent.name}</p>
                  <p className="truncate font-mono text-[12px] tabular-nums text-muted-foreground">
                    <RollingNumber text={formatDuration(rem)} />
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-background px-4 py-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-foreground">
              {selectedAgent.name} —{" "}
              <span className="text-muted-foreground">{selectedAgent.windowLabel}</span>
            </p>
            <p className="font-mono text-[18px] font-semibold tabular-nums text-foreground">
              <RollingNumber text={formatDuration(selectedRemaining)} />
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleHitLimit}
            className="gap-1.5 rounded-[10px]"
          >
            <AnimatedIcon kind="flame" className="size-4 text-soon" />
            Hit my limit
          </Button>
        </div>
      </div>
    </div>
  );
}
