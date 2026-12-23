"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { DashboardCharts } from "@/Components/Limits/DashboardCharts";
import { ResetRail, type RailTarget } from "@/Components/Limits/ResetRail";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import {
  AnimatedList,
  AnimatedListItem,
  PageReveal,
  ResetReadyPulse,
} from "@/Components/Motion/MotionPrimitives";
import { ResetDial } from "@/Components/Shell/ResetDial";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { DateTimePicker } from "@/Components/Ui/DateTimePicker";
import { DashboardSkeleton } from "@/Components/Ui/PageSkeletons";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import { MOTION_DURATION, MOTION_EASE } from "@/Lib/Motion";
import {
  formatCountdown,
  formatLimitTypeLabel,
  formatLocalDateTime,
  isSoon,
  isTodayInTimezone,
} from "@/Lib/Limits/Format";
import { cn } from "@/Lib/Utils";
import type {
  Agent,
  HistoryAnalytics,
  Limit,
  Notification,
  NotificationsPage,
  Preferences,
} from "@/Types/Contract";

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

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function defaultFixedResetInput(limit: Limit): string {
  if (limit.nextResetAt) return toLocalInput(limit.nextResetAt);
  const d = new Date();
  if (limit.type === "MONTHLY") {
    d.setMonth(d.getMonth() + 1);
  } else {
    d.setDate(d.getDate() + 7);
  }
  return toLocalInput(d.toISOString());
}

export function DashboardView() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [railMode, setRailMode] = useState<"FIVE_HOUR" | "WEEKLY">("FIVE_HOUR");
  const [startTarget, setStartTarget] = useState<FlattenedLimit | null>(null);
  const [starting, setStarting] = useState(false);
  const [fixedHitTarget, setFixedHitTarget] = useState<FlattenedLimit | null>(null);
  const [fixedResetValue, setFixedResetValue] = useState("");
  const [confirmFixedOpen, setConfirmFixedOpen] = useState(false);
  const [savingFixed, setSavingFixed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Agent | null>(null);
  const [deletingAgent, setDeletingAgent] = useState(false);
  const [togglingLimitId, setTogglingLimitId] = useState<string | null>(null);
  const [historyDays, setHistoryDays] = useState<7 | 30>(30);
  const [analytics, setAnalytics] = useState<HistoryAnalytics | null>(null);
  const [highlightedLimitId, setHighlightedLimitId] = useState<string | null>(null);

  const loadHistory = useCallback(async (days: 7 | 30) => {
    try {
      const res = await apiFetch(`/api/history?days=${days}`);
      if (res.ok) {
        setAnalytics((await res.json()) as HistoryAnalytics);
      }
    } catch {}
  }, []);

  async function loadData() {
    setError(null);
    try {
      const [agentsRes, prefsRes, notifsRes, historyRes] = await Promise.all([
        apiFetch("/api/agents"),
        apiFetch("/api/preferences"),
        apiFetch("/api/notifications"),
        apiFetch(`/api/history?days=${historyDays}`),
      ]);
      if (!agentsRes.ok) {
        throw new Error("Could not load agents");
      }
      setAgents((await agentsRes.json()) as Agent[]);
      if (prefsRes.ok) {
        setPrefs((await prefsRes.json()) as Preferences);
      }
      if (notifsRes.ok) {
        const page = (await notifsRes.json()) as NotificationsPage;
        setNotifications(page.items.slice(0, 4));
      }
      if (historyRes.ok) {
        setAnalytics((await historyRes.json()) as HistoryAnalytics);
      }
      window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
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
        const [agentsRes, prefsRes, notifsRes, historyRes] = await Promise.all([
          apiFetch("/api/agents"),
          apiFetch("/api/preferences"),
          apiFetch("/api/notifications"),
          apiFetch(`/api/history?days=${historyDays}`),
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
        if (notifsRes.ok) {
          const page = (await notifsRes.json()) as NotificationsPage;
          if (active) setNotifications(page.items.slice(0, 4));
        }
        if (historyRes.ok) {
          const historyData = (await historyRes.json()) as HistoryAnalytics;
          if (active) setAnalytics(historyData);
        }
        window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [historyDays]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { readyItems, coolingItems, statusHeadline } = useMemo(() => {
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

    let headline = "Add an agent to start tracking reset windows.";
    if (ready.length > 0) {
      headline = `${ready[0].agent.name} (${ready[0].limit.scope}) is available now.`;
    } else if (cooling.length > 0) {
      headline = `${cooling[0].agent.name} (${cooling[0].limit.scope}) frees up next in ${formatCountdown(
        cooling[0].limit.nextResetAt,
        nowMs
      )}.`;
    }

    return { readyItems: ready, coolingItems: cooling, statusHeadline: headline };
  }, [agents, nowMs]);

  async function handleStartConfirm() {
    if (!startTarget || starting) return;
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
      const data = (await res.json().catch(() => null)) as
        Agent | { error?: { message?: string } } | null;
      if (!res.ok) {
        const msg = (data as { error?: { message?: string } } | null)?.error?.message;
        throw new Error(msg ?? `Could not start window (${res.status})`);
      }
      const updated = data as Agent;
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success(`Started ${startTarget.agent.name} ${startTarget.limit.scope} window`);
      setStartTarget(null);
      void loadHistory(historyDays);
      window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start window");
    } finally {
      setStarting(false);
    }
  }

  async function handleToggleAlerts(agent: Agent, limit: Limit) {
    if (togglingLimitId === limit.id) return;
    setTogglingLimitId(limit.id);
    const nextEnabled = !limit.alertsEnabled;
    const toastId = toast.loading(
      `${nextEnabled ? "Enabling" : "Muting"} alerts for ${agent.name}...`
    );
    try {
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(agent.id)}/limits/${encodeURIComponent(limit.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextResetAt: limit.nextResetAt,
            alertsEnabled: nextEnabled,
          }),
        }
      );
      if (!res.ok) throw new Error("Could not update alert setting");
      const updated = (await res.json()) as Agent;
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success(
        nextEnabled ? `Alerts enabled for ${agent.name}` : `Alerts muted for ${agent.name}`,
        { id: toastId }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update alert", {
        id: toastId,
      });
    } finally {
      setTogglingLimitId(null);
    }
  }

  async function handleConfirmDeleteAgent() {
    if (!deleteTarget || deletingAgent) return;
    setDeletingAgent(true);
    try {
      const res = await apiFetch(`/api/agents/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete agent");
      setAgents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);
      void loadHistory(historyDays);
      window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete agent");
    } finally {
      setDeletingAgent(false);
    }
  }

  async function handleSaveFixedLimit() {
    if (!fixedHitTarget || savingFixed) return;
    setSavingFixed(true);
    try {
      const nextResetAt = fixedResetValue ? new Date(fixedResetValue).toISOString() : null;
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(fixedHitTarget.agent.id)}/limits/${encodeURIComponent(
          fixedHitTarget.limit.id
        )}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextResetAt,
            alertsEnabled: fixedHitTarget.limit.alertsEnabled,
          }),
        }
      );
      const data = (await res.json().catch(() => null)) as
        Agent | { error?: { message?: string } } | null;
      if (!res.ok) {
        const msg = (data as { error?: { message?: string } } | null)?.error?.message;
        throw new Error(msg ?? "Could not update reset time");
      }
      const updated = data as Agent;
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      toast.success(`Updated ${fixedHitTarget.agent.name} ${fixedHitTarget.limit.scope} reset`);
      setConfirmFixedOpen(false);
      setFixedHitTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update reset time");
    } finally {
      setSavingFixed(false);
    }
  }

  async function handleMarkNotifRead(id: string) {
    try {
      const res = await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: "POST",
      });
      if (!res.ok) return;
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
    } catch {}
  }

  function handleRailSelect(target: RailTarget) {
    const isReady =
      target.limit.status === "READY" ||
      !target.limit.nextResetAt ||
      new Date(target.limit.nextResetAt).getTime() <= nowMs;
    if (target.limit.type === "FIVE_HOUR" && isReady) {
      setStartTarget(target);
      return;
    }
    router.push(`/agents/${encodeURIComponent(target.agent.id)}`);
  }

  if (!loading && error) {
    return (
      <div className="rounded-[20px] border border-border bg-card p-6 text-center">
        <AnimatedIcon kind="alert" active className="mx-auto size-6 text-destructive" />
        <p className="mt-2 text-[14px] font-medium">{error}</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Check your connection or retry loading your agent timers.
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={loadData}>
          <AnimatedIcon kind="refresh" className="size-3.5" />
          Retry
        </Button>
      </div>
    );
  }

  if (!loading && agents.length === 0) {
    return (
      <PageReveal className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight">Dashboard</h1>
            <p className="text-[14px] text-muted-foreground">{statusHeadline}</p>
          </div>
          <Link href="/agents/new">
            <Button size="sm">
              <AnimatedIcon kind="plus" className="size-4" />
              Add timer
            </Button>
          </Link>
        </div>

        <ResetRail
          agents={[]}
          nowMs={nowMs}
          timezone={prefs.timezone}
          soonMinutes={prefs.soonMinutes}
        />

        <div className="rounded-[20px] border border-border bg-card p-8 text-center">
          <h2 className="text-[16px] font-semibold">No agents tracked yet</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            Your active 5-hour, weekly, and monthly timers will appear here once added. Press N
            anytime to add one.
          </p>
          <Link href="/agents/new" className="mt-4 inline-flex">
            <Button>
              <AnimatedIcon kind="plus" className="size-4" />
              Add your first agent
            </Button>
          </Link>
        </div>
      </PageReveal>
    );
  }

  const allTimers = [...readyItems, ...coolingItems];
  const fiveHourTimers = allTimers.filter((item) => item.limit.type === "FIVE_HOUR");
  const fixedTimers = allTimers.filter(
    (item) => item.limit.type === "WEEKLY" || item.limit.type === "MONTHLY"
  );
  const nextReadyFiveHour = readyItems.find((item) => item.limit.type === "FIVE_HOUR") ?? null;
  const nextReadyFixed =
    readyItems.find((item) => item.limit.type === "WEEKLY" || item.limit.type === "MONTHLY") ??
    null;
  const nextUp = coolingItems[0] ?? null;
  const readyAction =
    railMode === "FIVE_HOUR"
      ? nextReadyFiveHour
        ? {
            label: "I hit my limit",
            tip: `Start ${nextReadyFiveHour.agent.name} (${nextReadyFiveHour.limit.scope}) 5-hour cooldown`,
            onClick: () => setStartTarget(nextReadyFiveHour),
          }
        : null
      : nextReadyFixed
        ? {
            label: "I hit my limit",
            tip: `Set ${nextReadyFixed.agent.name} (${nextReadyFixed.limit.scope}) ${formatLimitTypeLabel(
              nextReadyFixed.limit.type
            ).toLowerCase()} reset time`,
            onClick: () => {
              setFixedHitTarget(nextReadyFixed);
              setFixedResetValue(defaultFixedResetInput(nextReadyFixed.limit));
            },
          }
        : null;

  const lockout7dMins = analytics?.totalLockoutMinutes7d ?? 0;
  const lockout7dLabel =
    lockout7dMins >= 60
      ? `${Math.floor(lockout7dMins / 60)}h ${lockout7dMins % 60}m`
      : `${lockout7dMins}m`;

  return (
    <PageReveal loading={loading} skeleton={<DashboardSkeleton />} className="space-y-6">
      <section className="flex flex-col items-center justify-between gap-6 rounded-[20px] border border-border bg-card p-5 sm:p-6 lg:flex-row">
        <div className="w-full space-y-4 lg:max-w-xl">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h1 className="text-[28px] font-semibold tracking-tight">Dashboard</h1>
              <Tooltip content="Track 5-hour rolling windows and fixed weekly/monthly reset schedules in one view.">
                <AnimatedIcon kind="info" className="size-4 text-muted-foreground" />
              </Tooltip>
            </div>
            <p className="text-[14px] text-muted-foreground">{statusHeadline}</p>
          </div>

          {nextUp ? (
            <div className="rounded-[14px] border border-border bg-secondary/40 px-4 py-3">
              <p className="text-[12px] font-medium text-muted-foreground">
                Frees up next · {nextUp.agent.name} ({nextUp.limit.scope})
              </p>
              <p className="mt-0.5 font-mono text-[28px] font-semibold tracking-tight tabular-nums text-foreground sm:text-[32px]">
                {formatCountdown(nextUp.limit.nextResetAt, nowMs)}
              </p>
            </div>
          ) : (
            <div className="rounded-[14px] border border-border bg-secondary/40 px-4 py-3">
              <p className="text-[12px] font-medium text-ready">All tracked limits ready</p>
              <p className="mt-0.5 text-[14px] text-muted-foreground">
                No agents are currently cooling down.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {readyAction ? (
              <Tooltip content={readyAction.tip}>
                <Button type="button" size="sm" variant="outline" onClick={readyAction.onClick}>
                  <AnimatedIcon kind="flame" className="size-4 text-soon" />
                  {readyAction.label}
                </Button>
              </Tooltip>
            ) : null}
            <Tooltip content="Press N anywhere to add a new timer">
              <Link href="/agents/new">
                <Button size="sm">
                  <AnimatedIcon kind="plus" className="size-4" />
                  Add timer
                </Button>
              </Link>
            </Tooltip>
          </div>
        </div>

        <ResetDial
          mode="dashboard"
          agents={agents}
          nowMs={nowMs}
          timezone={prefs.timezone}
          onHighlightLimit={setHighlightedLimitId}
        />
      </section>

      <section
        aria-label="Key timer statistics"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-[16px] border border-border bg-card p-4">
          <div className="flex items-center justify-between text-[13px] text-muted-foreground">
            <span>Available now</span>
            <Tooltip content="Count of tracked model limits currently in READY state.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-ready">
            {readyItems.length}
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-card p-4">
          <div className="flex items-center justify-between text-[13px] text-muted-foreground">
            <span>Cooling down</span>
            <Tooltip content="Count of active limits currently counting down to reset.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-primary">
            {coolingItems.length}
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-card p-4">
          <div className="flex items-center justify-between text-[13px] text-muted-foreground">
            <span>Limits hit (7d)</span>
            <Tooltip content="Recorded limit hits and window starts in the last 7 days vs the previous 7 days.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-mono text-[28px] font-semibold tabular-nums text-foreground">
              {analytics?.limitsHit7d ?? 0}
            </p>
            {analytics && analytics.limitsHitDelta !== 0 ? (
              <span
                className={cn(
                  "text-[12px] font-medium tabular-nums",
                  analytics.limitsHitDelta > 0 ? "text-soon" : "text-ready"
                )}
              >
                {analytics.limitsHitDelta > 0
                  ? `+${analytics.limitsHitDelta}`
                  : analytics.limitsHitDelta}{" "}
                vs prev 7d
              </span>
            ) : null}
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-card p-4">
          <div className="flex items-center justify-between text-[13px] text-muted-foreground">
            <span>Locked out (7d)</span>
            <Tooltip content="Total time spent locked out over the last 7 days, merging overlapping cooldowns.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-foreground">
            {lockout7dLabel}
          </p>
        </div>
      </section>

      <ResetRail
        agents={agents}
        nowMs={nowMs}
        timezone={prefs.timezone}
        soonMinutes={prefs.soonMinutes}
        viewMode={railMode}
        onViewModeChange={setRailMode}
        onSelectLimit={handleRailSelect}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <section aria-labelledby="timers-heading" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2 id="timers-heading" className="text-[16px] font-semibold">
                Timers ({allTimers.length})
              </h2>
              <Tooltip content="5-hour windows start on demand. Weekly & Monthly quotas follow fixed reset dates—click I hit my limit on a Weekly/Monthly row to set or update its reset time.">
                <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
              </Tooltip>
            </div>
            <span className="text-[13px] text-muted-foreground">Timezone: {prefs.timezone}</span>
          </div>

          <AnimatedList className="divide-y divide-border rounded-[20px] border border-border bg-card overflow-hidden">
            {allTimers.map(({ agent, limit }) => {
              const resetMs = limit.nextResetAt ? new Date(limit.nextResetAt).getTime() : null;
              const isReady = limit.status === "READY" || !resetMs || resetMs <= nowMs;
              const threshold = prefs.soonMinutes[limit.type] ?? 30;
              const soon = !isReady && isSoon(limit.nextResetAt, nowMs, threshold);
              const today = !isReady && isTodayInTimezone(limit.nextResetAt, nowMs, prefs.timezone);
              const blockedByHigherCap =
                isReady && limit.type === "FIVE_HOUR"
                  ? agent.limits.find(
                      (other) =>
                        (other.type === "WEEKLY" || other.type === "MONTHLY") &&
                        other.status === "COOLING" &&
                        other.nextResetAt &&
                        new Date(other.nextResetAt).getTime() > nowMs
                    )
                  : undefined;

              return (
                <AnimatedListItem
                  key={limit.id}
                  layoutId={`timer-${limit.id}`}
                  className={cn(
                    "group/timer flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-[background-color,transform] duration-150 hover:bg-secondary/40 active:scale-[0.995] md:hover:[transform:perspective(800px)_rotateX(1deg)]",
                    highlightedLimitId === limit.id &&
                      "bg-primary/10 ring-1 ring-inset ring-primary/40"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ResetReadyPulse ready={isReady}>
                      <AgentLogo
                        name={agent.name}
                        logoUrl={agent.logoUrl}
                        presetKey={agent.presetKey}
                        size="sm"
                      />
                    </ResetReadyPulse>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/agents/${agent.id}`}
                          className="truncate text-[14px] font-medium hover:underline"
                        >
                          {agent.name}
                        </Link>
                        <Badge>{formatLimitTypeLabel(limit.type)}</Badge>
                        {isReady ? <Badge variant="ready">Ready</Badge> : null}
                        {blockedByHigherCap ? (
                          <Tooltip
                            content={`Your 5-hour window is ready, but usage is paused until ${formatLimitTypeLabel(
                              blockedByHigherCap.type
                            ).toLowerCase()} resets.`}
                          >
                            <Badge variant="soon">
                              Blocked by {formatLimitTypeLabel(blockedByHigherCap.type)}
                            </Badge>
                          </Tooltip>
                        ) : null}
                        {soon ? <Badge variant="soon">Soon</Badge> : null}
                        {today ? <Badge variant="outline">Today</Badge> : null}
                      </div>
                      <p className="truncate text-[13px] text-muted-foreground transition-colors group-hover/timer:text-foreground">
                        {limit.scope}
                        {!isReady ? (
                          <>
                            {" · "}
                            <span className="transition-colors group-hover/timer:text-primary">
                              Resets {formatLocalDateTime(limit.nextResetAt, prefs.timezone)}
                            </span>
                          </>
                        ) : (
                          " · Available now"
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <AnimatePresence mode="wait" initial={false}>
                      {!isReady ? (
                        <motion.span
                          key="countdown"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                          className={`mr-1 text-[14px] font-semibold tabular-nums ${
                            soon ? "text-soon" : "text-foreground"
                          }`}
                        >
                          {formatCountdown(limit.nextResetAt, nowMs)}
                        </motion.span>
                      ) : limit.type === "FIVE_HOUR" ? (
                        <motion.div
                          key="start-btn"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                        >
                          <Tooltip content="Start 5-hour window">
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => setStartTarget({ agent, limit })}
                            >
                              <AnimatedIcon kind="play" className="size-3" />
                              Start
                            </Button>
                          </Tooltip>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    <div className="flex items-center gap-1 rounded-[10px] border border-border bg-secondary/40 p-0.5">
                      <Tooltip content={limit.alertsEnabled ? "Mute alerts" : "Enable alerts"}>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={togglingLimitId === limit.id}
                          aria-label={limit.alertsEnabled ? "Mute alerts" : "Enable alerts"}
                          onClick={() => handleToggleAlerts(agent, limit)}
                        >
                          {togglingLimitId === limit.id ? (
                            <AnimatedIcon kind="loader" active className="size-3.5 text-primary" />
                          ) : limit.alertsEnabled ? (
                            <AnimatedIcon kind="bell" className="size-3.5 text-primary" />
                          ) : (
                            <AnimatedIcon
                              kind="bell-off"
                              className="size-3.5 text-muted-foreground"
                            />
                          )}
                        </Button>
                      </Tooltip>

                      <Tooltip content={`Edit ${agent.name}`}>
                        <Link
                          href={`/agents/${agent.id}`}
                          aria-label={`Edit ${agent.name}`}
                          className="inline-flex size-7 items-center justify-center rounded-[8px] text-secondary-foreground transition-colors hover:bg-secondary"
                        >
                          <AnimatedIcon kind="edit" className="size-3.5" />
                        </Link>
                      </Tooltip>

                      <Tooltip content={`Delete ${agent.name}`}>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Delete ${agent.name}`}
                          onClick={() => setDeleteTarget(agent)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <AnimatedIcon kind="trash" className="size-3.5" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                </AnimatedListItem>
              );
            })}
          </AnimatedList>
        </section>

        <aside aria-label="Notifications panel" className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[16px] font-semibold">Alerts</h2>
              <Tooltip content="In-app Today, Soon, and Reset reminders based on your Settings lead times.">
                <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
              </Tooltip>
            </div>
            <Link href="/notifications" className="text-[13px] text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="rounded-[20px] border border-border bg-card divide-y divide-border overflow-hidden">
            {notifications.length === 0 ? (
              <div className="p-4 text-[13px] text-muted-foreground">
                No alerts yet. Reset, Soon, and Today notifications will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="text-[13px] text-foreground">{n.message}</p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      {formatLocalDateTime(n.createdAt, prefs.timezone)}
                    </p>
                  </div>
                  {!n.readAt ? (
                    <Tooltip content="Mark as read">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        aria-label="Mark notification read"
                        onClick={() => handleMarkNotifRead(n.id)}
                      >
                        <AnimatedIcon kind="check" className="size-3.5" />
                      </Button>
                    </Tooltip>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      <DashboardCharts
        analytics={analytics}
        agents={agents}
        notifications={notifications}
        nowMs={nowMs}
        timezone={prefs.timezone}
        days={historyDays}
        onDaysChange={(next) => setHistoryDays(next)}
      />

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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete agent?"}
        description="This removes the agent and all of its tracked reset timers."
        confirmLabel="Yes, delete"
        cancelLabel="No"
        destructive
        loading={deletingAgent}
        onConfirm={handleConfirmDeleteAgent}
        onOpenChange={(open) => {
          if (!open && !deletingAgent) setDeleteTarget(null);
        }}
      />

      {fixedHitTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fixed-limit-title"
        >
          <div className="w-full max-w-md rounded-[20px] border border-border bg-card p-5 shadow-lg space-y-4">
            <div className="space-y-1">
              <h2 id="fixed-limit-title" className="text-base font-semibold">
                {fixedHitTarget.agent.name} · {fixedHitTarget.limit.scope} (
                {formatLimitTypeLabel(fixedHitTarget.limit.type)})
              </h2>
              <p className="text-xs text-muted-foreground">
                Set the reset date and time shown in your tool. If this cap is reached, usage stays
                paused until this reset even when a 5-hour window is ready.
              </p>
            </div>
            <DateTimePicker
              value={fixedResetValue}
              clearable
              placeholder="Pick next reset date & time..."
              onChange={setFixedResetValue}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={savingFixed}
                onClick={() => setFixedHitTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={savingFixed}
                onClick={() => setConfirmFixedOpen(true)}
              >
                Save reset time
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmFixedOpen}
        title="Update reset time?"
        description={
          fixedHitTarget
            ? `Confirm updating the ${formatLimitTypeLabel(
                fixedHitTarget.limit.type
              ).toLowerCase()} reset time for ${fixedHitTarget.agent.name}?`
            : ""
        }
        confirmLabel="Yes, update"
        cancelLabel="No"
        loading={savingFixed}
        onConfirm={handleSaveFixedLimit}
        onOpenChange={(open) => {
          if (!open && !savingFixed) setConfirmFixedOpen(false);
        }}
      />
    </PageReveal>
  );
}
