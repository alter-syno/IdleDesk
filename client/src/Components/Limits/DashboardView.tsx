"use client";

import {
  AlertCircle,
  Bell,
  BellOff,
  Check,
  Flame,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { ResetRail, type RailTarget } from "@/Components/Limits/ResetRail";
import {
  AnimatedList,
  AnimatedListItem,
  ResetReadyPulse,
  SkeletonCrossfade,
} from "@/Components/Motion/MotionPrimitives";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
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
import type { Agent, Limit, Notification, NotificationsPage, Preferences } from "@/Types/Contract";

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
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [startTarget, setStartTarget] = useState<FlattenedLimit | null>(null);
  const [starting, setStarting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Agent | null>(null);
  const [deletingAgent, setDeletingAgent] = useState(false);
  const [togglingLimitId, setTogglingLimitId] = useState<string | null>(null);

  async function loadData() {
    setError(null);
    try {
      const [agentsRes, prefsRes, notifsRes] = await Promise.all([
        apiFetch("/api/agents"),
        apiFetch("/api/preferences"),
        apiFetch("/api/notifications"),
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
        const [agentsRes, prefsRes, notifsRes] = await Promise.all([
          apiFetch("/api/agents"),
          apiFetch("/api/preferences"),
          apiFetch("/api/notifications"),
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
  }, []);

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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete agent");
    } finally {
      setDeletingAgent(false);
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

  if (loading) {
    return (
      <SkeletonCrossfade loading={loading} skeleton={<DashboardSkeleton />}>
        <div />
      </SkeletonCrossfade>
    );
  }

  if (error) {
    return (
      <div className="rounded-[20px] border border-border bg-card p-6 text-center">
        <AlertCircle className="mx-auto size-6 text-destructive" />
        <p className="mt-2 text-[14px] font-medium">{error}</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Check your connection or retry loading your agent timers.
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={loadData}>
          <RefreshCw className="size-3.5" />
          Retry
        </Button>
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight">Dashboard</h1>
            <p className="text-[14px] text-muted-foreground">{statusHeadline}</p>
          </div>
          <Link href="/agents/new">
            <Button size="sm">
              <Plus className="size-4" />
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
              <Plus className="size-4" />
              Add your first agent
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const allTimers = [...readyItems, ...coolingItems];
  const nextReadyFiveHour = readyItems.find((item) => item.limit.type === "FIVE_HOUR") ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">Dashboard</h1>
          <p className="text-[14px] text-muted-foreground">{statusHeadline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tooltip
            content={
              nextReadyFiveHour
                ? `Start ${nextReadyFiveHour.agent.name} (${nextReadyFiveHour.limit.scope}) 5-hour cooldown`
                : "All 5-hour windows are currently cooling down"
            }
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!nextReadyFiveHour}
              onClick={() => {
                if (nextReadyFiveHour) setStartTarget(nextReadyFiveHour);
              }}
            >
              <Flame className="size-4 text-soon" />
              {nextReadyFiveHour ? "I hit my limit" : "5-hour timer running"}
            </Button>
          </Tooltip>
          <Tooltip content="Press N anywhere to add a new timer">
            <Link href="/agents/new">
              <Button size="sm">
                <Plus className="size-4" />
                Add timer
              </Button>
            </Link>
          </Tooltip>
        </div>
      </div>

      <ResetRail
        agents={agents}
        nowMs={nowMs}
        timezone={prefs.timezone}
        soonMinutes={prefs.soonMinutes}
        onSelectLimit={handleRailSelect}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <section aria-labelledby="timers-heading" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 id="timers-heading" className="text-[16px] font-semibold">
              Timers ({allTimers.length})
            </h2>
            <span className="text-[13px] text-muted-foreground">{prefs.timezone}</span>
          </div>

          <AnimatedList className="divide-y divide-border rounded-[20px] border border-border bg-card overflow-hidden">
            {allTimers.map(({ agent, limit }) => {
              const resetMs = limit.nextResetAt ? new Date(limit.nextResetAt).getTime() : null;
              const isReady = limit.status === "READY" || !resetMs || resetMs <= nowMs;
              const threshold = prefs.soonMinutes[limit.type] ?? 30;
              const soon = !isReady && isSoon(limit.nextResetAt, nowMs, threshold);
              const today = !isReady && isTodayInTimezone(limit.nextResetAt, nowMs, prefs.timezone);

              return (
                <AnimatedListItem
                  key={limit.id}
                  layoutId={`timer-${limit.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/40"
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
                        {soon ? <Badge variant="soon">Soon</Badge> : null}
                        {today ? <Badge variant="outline">Today</Badge> : null}
                      </div>
                      <p className="truncate text-[13px] text-muted-foreground">
                        {limit.scope}
                        {!isReady
                          ? ` · Resets ${formatLocalDateTime(limit.nextResetAt, prefs.timezone)}`
                          : " · Available now"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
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
                              <Play className="size-3" />
                              Start
                            </Button>
                          </Tooltip>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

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
                          <Loader2 className="size-3.5 animate-spin text-primary" />
                        ) : limit.alertsEnabled ? (
                          <Bell className="size-3.5 text-primary" />
                        ) : (
                          <BellOff className="size-3.5 text-muted-foreground" />
                        )}
                      </Button>
                    </Tooltip>

                    <Tooltip content={`Edit ${agent.name}`}>
                      <Link
                        href={`/agents/${agent.id}`}
                        aria-label={`Edit ${agent.name}`}
                        className="inline-flex size-7 items-center justify-center rounded-[8px] border border-border bg-secondary text-secondary-foreground transition-colors hover:bg-secondary/80"
                      >
                        <Pencil className="size-3.5" />
                      </Link>
                    </Tooltip>

                    <Tooltip content={`Delete ${agent.name}`}>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Delete ${agent.name}`}
                        onClick={() => setDeleteTarget(agent)}
                      >
                        <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </Tooltip>
                  </div>
                </AnimatedListItem>
              );
            })}
          </AnimatedList>
        </section>

        <aside aria-label="Notifications panel" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Alerts</h2>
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
                        <Check className="size-3.5" />
                      </Button>
                    </Tooltip>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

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
    </div>
  );
}
