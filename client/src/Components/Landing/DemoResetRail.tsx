"use client";

import { useEffect, useState } from "react";
import { ResetRail } from "@/Components/Limits/ResetRail";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import type { Agent } from "@/Types/Contract";

function buildInitialDemoAgents(baseMs: number): Agent[] {
  return [
    {
      id: "demo-claude",
      name: "Claude Code",
      presetKey: "claude-code",
      plan: "max",
      logoUrl: null,
      purchaseDate: "2026-01-15T00:00:00.000Z",
      limits: [
        {
          id: "demo-claude-5h",
          type: "FIVE_HOUR",
          scope: "Session",
          anchor: "FIRST_USE",
          windowMinutes: 300,
          nextResetAt: null,
          status: "READY",
          alertsEnabled: true,
        },
        {
          id: "demo-claude-wk",
          type: "WEEKLY",
          scope: "All models",
          anchor: "FIXED",
          windowMinutes: null,
          nextResetAt: new Date(baseMs + 2 * 24 * 60 * 60 * 1000).toISOString(),
          status: "COOLING",
          alertsEnabled: true,
        },
      ],
    },
    {
      id: "demo-cursor",
      name: "Cursor",
      presetKey: "cursor",
      plan: "pro",
      logoUrl: null,
      purchaseDate: "2026-02-01T00:00:00.000Z",
      limits: [
        {
          id: "demo-cursor-wk",
          type: "WEEKLY",
          scope: "Fast requests",
          anchor: "FIXED",
          windowMinutes: null,
          nextResetAt: new Date(baseMs + 4 * 24 * 60 * 60 * 1000).toISOString(),
          status: "COOLING",
          alertsEnabled: true,
        },
      ],
    },
    {
      id: "demo-codex",
      name: "Codex",
      presetKey: "codex",
      plan: "plus",
      logoUrl: null,
      purchaseDate: "2026-02-10T00:00:00.000Z",
      limits: [
        {
          id: "demo-codex-5h",
          type: "FIVE_HOUR",
          scope: "Tasks",
          anchor: "FIRST_USE",
          windowMinutes: 300,
          nextResetAt: new Date(baseMs + 92 * 60 * 1000).toISOString(),
          status: "COOLING",
          alertsEnabled: true,
        },
      ],
    },
  ];
}

export function DemoResetRail() {
  const [nowMs, setNowMs] = useState<number>(0);
  const [agents, setAgents] = useState<Agent[]>(() => buildInitialDemoAgents(0));

  useEffect(() => {
    const initTimer = setTimeout(() => {
      const start = Date.now();
      setNowMs(start);
      setAgents(buildInitialDemoAgents(start));
    }, 0);
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(id);
    };
  }, []);

  const claudeFiveHour = agents[0]?.limits[0];
  const isClaudeCooling =
    claudeFiveHour?.status === "COOLING" && Boolean(claudeFiveHour.nextResetAt);

  function handleHitLimit() {
    const resetAt = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();
    setAgents((prev) =>
      prev.map((a) =>
        a.id === "demo-claude"
          ? {
              ...a,
              limits: a.limits.map((l) =>
                l.id === "demo-claude-5h" ? { ...l, status: "COOLING", nextResetAt: resetAt } : l
              ),
            }
          : a
      )
    );
  }

  function handleResetDemo() {
    const now = Date.now();
    setNowMs(now);
    setAgents(buildInitialDemoAgents(now));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border bg-secondary/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Badge variant="accent">Interactive demo</Badge>
          <span className="text-[14px] text-muted-foreground">
            Click &ldquo;I hit my limit&rdquo; to start a live 5-hour countdown on Claude Code.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={handleHitLimit} disabled={isClaudeCooling}>
            <AnimatedIcon kind="flame" className="size-4" />
            {isClaudeCooling ? "5-hour timer running" : "I hit my limit"}
          </Button>
          {isClaudeCooling ? (
            <Button type="button" size="sm" variant="outline" onClick={handleResetDemo}>
              <AnimatedIcon kind="rotate-ccw" className="size-3.5" />
              Reset demo
            </Button>
          ) : null}
        </div>
      </div>

      <ResetRail
        agents={agents}
        nowMs={nowMs}
        timezone="UTC"
        soonMinutes={{ FIVE_HOUR: 30, WEEKLY: 180, MONTHLY: 1440 }}
        title="Live reset rail (Demo)"
      />
    </div>
  );
}
