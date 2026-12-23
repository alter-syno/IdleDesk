"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import type { DialAgentRing } from "@/Components/Shell/ResetDialCanvas";
import { Button } from "@/Components/Ui/Button";
import { cn } from "@/Lib/Utils";

const ResetDialCanvas = dynamic(() => import("@/Components/Shell/ResetDialCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-36 w-36 animate-pulse rounded-full border-4 border-primary/25 border-t-primary" />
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
}: {
  rings: DialAgentRing[];
  selectedId: string;
  onSelect: (id: string) => void;
  formProgress: number;
  formStatus: "idle" | "error" | "success";
}) {
  const radii = [74, 56, 38];
  const arcLen = (r: number) => 2 * Math.PI * r * 0.83;
  const statusStroke =
    formStatus === "error" ? "#ef4444" : formStatus === "success" ? "#16a34a" : "#2452f5";

  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full max-h-[280px] select-none"
      role="img"
      aria-label="IdleDesk reset dial preview"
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
        const r = radii[idx] ?? 38;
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

export function ResetDial({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme } = useTheme();
  const { progress: formProgress, status: formStatus } = useAuthDial();
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedId, setSelectedId] = useState<string>("claude-code");
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(DEMO_AGENTS.map((agent) => [agent.id, agent.initialRemaining]))
  );
  const [activeCooldowns, setActiveCooldowns] = useState<Record<string, boolean>>({});
  const [webglSupported, setWebglSupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener("change", onChange);

    queueMicrotask(() => {
      setReducedMotion(media.matches);
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        setWebglSupported(Boolean(gl));
      } catch {
        setWebglSupported(false);
      }
    });

    return () => media.removeEventListener("change", onChange);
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
  }, []);

  const rings: DialAgentRing[] = useMemo(
    () =>
      DEMO_AGENTS.map((agent) => {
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
      }),
    [remainingMap, activeCooldowns]
  );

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

  const use3D = webglSupported && !reducedMotion;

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
        className="w-full border-b border-border bg-secondary/40 px-4 py-4"
        aria-label="Interactive reset dial demo"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Demo
            </span>
            <span className="text-[13px] font-semibold text-foreground">Reset dial</span>
          </div>
          <div className="flex items-center gap-1.5">
            {DEMO_AGENTS.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                aria-label={`Inspect ${agent.name} demo window`}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors",
                  selectedId === agent.id
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                <AgentLogo name={agent.name} logoUrl={null} presetKey={agent.presetKey} size="sm" />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-4">
          <div className="h-24 w-24 shrink-0">
            {use3D ? (
              <DialErrorBoundary fallback={fallbackSvg}>
                <ResetDialCanvas
                  rings={rings}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  formProgress={formProgress}
                  formStatus={formStatus}
                  paused={!isVisible}
                  isDark={resolvedTheme === "dark"}
                />
              </DialErrorBoundary>
            ) : (
              fallbackSvg
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="truncate text-[13px] font-medium text-foreground">
              {selectedAgent.name} ·{" "}
              <span className="text-muted-foreground">{selectedAgent.windowLabel}</span>
            </p>
            <p className="font-mono text-[16px] font-semibold tabular-nums text-foreground">
              {formatDuration(selectedRemaining)}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleHitLimit}
              className="h-7 gap-1.5 rounded-[8px] px-2.5 text-[12px]"
            >
              <AnimatedIcon kind="flame" className="size-3.5 text-soon" />
              Hit my limit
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
              paused={!isVisible}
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
                    {formatDuration(rem)}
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
              {formatDuration(selectedRemaining)}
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
