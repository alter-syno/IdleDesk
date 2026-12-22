"use client";

import { AlertCircle, ArrowRight, Info, Play, Plus, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import {
  formatCountdown,
  formatLimitTypeLabel,
  formatLocalDateTime,
  isSoon,
  isTodayInTimezone,
} from "@/Lib/Limits/Format";
import type { Agent, Limit, Preferences } from "@/Types/Contract";

interface FlattenedLimit {
  agent: Agent;
  limit: Limit;
}

const DEFAULT_PREFS: Preferences = {
  timezone: "UTC",
  emailEnabled: true,
  inAppEnabled: true,
  soonMinutes: {
    FIVE_HOUR: 30,
    WEEKLY: 180,
    MONTHLY: 1440,
  },
  quietHours: null,
};

export function DashboardView() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [startTarget, setStartTarget] = useState<FlattenedLimit | null>(null);
  const [starting, setStarting] = useState(false);

  async function loadData() {
    setError(null);
    try {
      const [agentsRes, prefsRes] = await Promise.all([
        apiFetch("/api/agents"),
        apiFetch("/api/preferences"),
      ]);
      if (!agentsRes.ok) {
        throw new Error("Could not load agents");
      }
      const agentsData = (await agentsRes.json()) as Agent[];
      setAgents(agentsData);
      if (prefsRes.ok) {
        setPrefs((await prefsRes.json()) as Preferences);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [agentsRes, prefsRes] = await Promise.all([
          apiFetch("/api/agents"),
          apiFetch("/api/preferences"),
        ]);
        if (!agentsRes.ok) {
          throw new Error("Could not load agents");
        }
        const agentsData = (await agentsRes.json()) as Agent[];
        if (!active) return;
        setAgents(agentsData);
        if (prefsRes.ok) {
          const prefsData = (await prefsRes.json()) as Preferences;
          if (active) setPrefs(prefsData);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { readyItems, coolingItems } = useMemo(() => {
    const ready: FlattenedLimit[] = [];
    const cooling: FlattenedLimit[] = [];

    for (const agent of agents) {
      for (const limit of agent.limits) {
        const isReady =
          limit.status === "READY" ||
          !limit.nextResetAt ||
          new Date(limit.nextResetAt).getTime() <= nowMs;
        if (isReady && limit.type === "FIVE_HOUR") {
          ready.push({ agent, limit });
        } else if (limit.status === "READY" && !limit.nextResetAt) {
          ready.push({ agent, limit });
        } else {
          cooling.push({ agent, limit });
        }
      }
    }

    cooling.sort((a, b) => {
      const aTime = a.limit.nextResetAt ? new Date(a.limit.nextResetAt).getTime() : Infinity;
      const bTime = b.limit.nextResetAt ? new Date(b.limit.nextResetAt).getTime() : Infinity;
      return aTime - bTime;
    });

    return { readyItems: ready, coolingItems: cooling };
  }, [agents, nowMs]);

  async function handleStartConfirm() {
    if (!startTarget) return;
    setStarting(true);
    try {
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(startTarget.agent.id)}/limits/${encodeURIComponent(
          startTarget.limit.id
        )}/start`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      if (!res.ok) {
        throw new Error("Could not start window");
      }
      const updated = (await res.json()) as Agent;
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success(`Started ${startTarget.agent.name} ${startTarget.limit.scope} window`);
      setStartTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start window");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-8 w-28 animate-pulse rounded bg-muted" />
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-md border border-border bg-muted/40"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <AlertCircle className="mx-auto size-6 text-destructive" />
        <p className="mt-2 text-sm font-medium">{error}</p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={loadData}>
          <RefreshCw className="size-3.5" />
          Retry
        </Button>
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <h1 className="text-lg font-semibold">No agents tracked yet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add your first AI coding agent to track limit resets and receive alerts.
        </p>
        <Link href="/agents/new" className="mt-4 inline-flex">
          <Button>
            <Plus className="size-4" />
            Add agent
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Live reset timers ordered soonest first ({prefs.timezone}).
          </p>
        </div>
        <Link href="/agents/new">
          <Button size="sm">
            <Plus className="size-4" />
            Add agent
          </Button>
        </Link>
      </div>

      <section aria-labelledby="available-heading" className="space-y-2">
        <div className="flex items-center gap-1.5">
          <h2
            id="available-heading"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Available now ({readyItems.length})
          </h2>
          <Tooltip content="Limits that are ready to use or waiting for you to start a 5-hour window.">
            <Info className="size-3.5 text-muted-foreground" />
          </Tooltip>
        </div>

        {readyItems.length === 0 ? (
          <div className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            No limits are currently idle.
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {readyItems.map(({ agent, limit }) => (
              <motion.div
                layout
                key={limit.id}
                transition={{ duration: 0.18 }}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <AgentLogo
                    name={agent.name}
                    logoUrl={agent.logoUrl}
                    presetKey={agent.presetKey}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/agents/${agent.id}`}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {agent.name}
                      </Link>
                      <Badge>{formatLimitTypeLabel(limit.type)}</Badge>
                      <Badge variant="ready">Ready</Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{limit.scope}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {limit.type === "FIVE_HOUR" ? (
                    <Tooltip content="Start the 5-hour cooldown timer from right now">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setStartTarget({ agent, limit })}
                      >
                        <Play className="size-3.5" />
                        Start window
                      </Button>
                    </Tooltip>
                  ) : null}
                  <Tooltip content={`Open ${agent.name} details`}>
                    <Link
                      href={`/agents/${agent.id}`}
                      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`View ${agent.name}`}
                    >
                      <ArrowRight className="size-4" />
                    </Link>
                  </Tooltip>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="cooling-heading" className="space-y-2">
        <div className="flex items-center gap-1.5">
          <h2
            id="cooling-heading"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Cooling down ({coolingItems.length})
          </h2>
          <Tooltip content="Active cooldowns ordered by soonest reset time.">
            <Info className="size-3.5 text-muted-foreground" />
          </Tooltip>
        </div>

        {coolingItems.length === 0 ? (
          <div className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            All tracked limits are available.
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {coolingItems.map(({ agent, limit }) => {
              const threshold = prefs.soonMinutes[limit.type] ?? 30;
              const soon = isSoon(limit.nextResetAt, nowMs, threshold);
              const today = isTodayInTimezone(limit.nextResetAt, nowMs, prefs.timezone);

              return (
                <motion.div
                  layout
                  key={limit.id}
                  transition={{ duration: 0.18 }}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AgentLogo
                      name={agent.name}
                      logoUrl={agent.logoUrl}
                      presetKey={agent.presetKey}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/agents/${agent.id}`}
                          className="truncate text-sm font-medium hover:underline"
                        >
                          {agent.name}
                        </Link>
                        <Badge>{formatLimitTypeLabel(limit.type)}</Badge>
                        {soon ? <Badge variant="soon">Soon</Badge> : null}
                        {today ? <Badge variant="outline">Today</Badge> : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {limit.scope} · Resets{" "}
                        {formatLocalDateTime(limit.nextResetAt, prefs.timezone)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-medium tabular-nums">
                      {formatCountdown(limit.nextResetAt, nowMs)}
                    </span>
                    <Tooltip content={`Open ${agent.name} details`}>
                      <Link
                        href={`/agents/${agent.id}`}
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`View ${agent.name}`}
                      >
                        <ArrowRight className="size-4" />
                      </Link>
                    </Tooltip>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(startTarget)}
        title="Start 5-hour window?"
        description={
          startTarget
            ? `Start the ${startTarget.limit.scope} cooldown timer for ${startTarget.agent.name} now?`
            : ""
        }
        confirmLabel="Start window"
        loading={starting}
        onConfirm={handleStartConfirm}
        onOpenChange={(open) => {
          if (!open) setStartTarget(null);
        }}
      />
    </div>
  );
}
