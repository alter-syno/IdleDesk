"use client";

import { MoreVertical } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { DashboardCharts } from "@/Components/Limits/DashboardCharts";
import { ResetRail, type RailTarget } from "@/Components/Limits/ResetRail";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { CountdownGauge } from "@/Components/Motion/CountdownGauge";
import {
  AnimatedList,
  AnimatedListItem,
  PageReveal,
  ResetReadyPulse,
} from "@/Components/Motion/MotionPrimitives";
import { RollingNumber } from "@/Components/Motion/RollingNumber";
import { ResetDial } from "@/Components/Shell/ResetDial";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { DateTimePicker } from "@/Components/Ui/DateTimePicker";
import { DashboardSkeleton } from "@/Components/Ui/PageSkeletons";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import { MOTION_EASE, POPOVER_VARIANTS } from "@/Lib/Motion";
import {
  formatCountdown,
  formatCountdownNoSeconds,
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
  const [selectedTimerId, setSelectedTimerId] = useState<string | null>(null);
  const [openKebabId, setOpenKebabId] = useState<string | null>(null);
  const [windowMenuOpen, setWindowMenuOpen] = useState(false);
  const [upNextMenuOpen, setUpNextMenuOpen] = useState(false);
  const windowMenuRef = useRef<HTMLDivElement | null>(null);
  const upNextMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openKebabId && !windowMenuOpen && !upNextMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (windowMenuOpen && windowMenuRef.current && target && !windowMenuRef.current.contains(target)) {
        setWindowMenuOpen(false);
      }
      if (upNextMenuOpen && upNextMenuRef.current && target && !upNextMenuRef.current.contains(target)) {
        setUpNextMenuOpen(false);
      }
      if (openKebabId && !(target instanceof Element && target.closest("[data-kebab-menu]"))) {
        setOpenKebabId(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenKebabId(null);
        setWindowMenuOpen(false);
        setUpNextMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openKebabId, windowMenuOpen, upNextMenuOpen]);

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
    const onReadAll = () => {
      const nowIso = new Date().toISOString();
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? nowIso })));
    };
    const onCleared = () => {
      setNotifications([]);
    };
    window.addEventListener("idledesk:notifications-read-all", onReadAll);
    window.addEventListener("idledesk:notifications-cleared", onCleared);
    return () => {
      active = false;
      window.removeEventListener("idledesk:notifications-read-all", onReadAll);
      window.removeEventListener("idledesk:notifications-cleared", onCleared);
    };
  }, [historyDays]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { readyItems, coolingItems, allTrackedItems } = useMemo(() => {
    const ready: FlattenedLimit[] = [];
    const cooling: FlattenedLimit[] = [];
    const allTracked: FlattenedLimit[] = [];

    for (const agent of agents) {
      const hasCoolingHigherCap = agent.limits.some(
        (other) =>
          (other.type === "WEEKLY" || other.type === "MONTHLY") &&
          other.status === "COOLING" &&
          other.nextResetAt &&
          new Date(other.nextResetAt).getTime() > nowMs
      );
      for (const limit of agent.limits) {
        allTracked.push({ agent, limit });
        const isReady =
          limit.status === "READY" ||
          !limit.nextResetAt ||
          new Date(limit.nextResetAt).getTime() <= nowMs;
        const blockedByHigherCap = limit.type === "FIVE_HOUR" && hasCoolingHigherCap;
        if (isReady && !blockedByHigherCap && limit.type === "FIVE_HOUR") {
          ready.push({ agent, limit });
        } else if (limit.status === "READY" && !limit.nextResetAt && !blockedByHigherCap) {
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

    return { readyItems: ready, coolingItems: cooling, allTrackedItems: allTracked };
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
      void loadHistory(historyDays);
      window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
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
      window.dispatchEvent(new CustomEvent("idledesk:notifications-updated"));
    } catch {}
  }

  function handleRailSelect(target: RailTarget) {
    setSelectedTimerId(target.limit.id);
    const isReady =
      target.limit.status === "READY" ||
      !target.limit.nextResetAt ||
      new Date(target.limit.nextResetAt).getTime() <= nowMs;
    if (target.limit.type === "FIVE_HOUR" && isReady) {
      setStartTarget(target);
      return;
    }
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
            <p className="text-[14px] text-muted-foreground">
              Add an agent to start tracking reset windows.
            </p>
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

  const allTimers = allTrackedItems;
  const defaultEntry = coolingItems[0] ?? readyItems[0] ?? allTimers[0] ?? null;
  const selectedEntry =
    (selectedTimerId ? allTimers.find((t) => t.limit.id === selectedTimerId) : null) ??
    defaultEntry;
  const isCustomSelection = Boolean(
    selectedEntry && defaultEntry && selectedEntry.limit.id !== defaultEntry.limit.id
  );
  const selectedAgentLimits = selectedEntry ? selectedEntry.agent.limits : [];

  const upNextChips = coolingItems
    .filter((c) => c.limit.id !== selectedEntry?.limit.id)
    .slice(0, 2);

  function getSpanMs(limit: Limit): number {
    if (limit.type === "FIVE_HOUR") return (limit.windowMinutes ?? 300) * 60_000;
    if (limit.type === "WEEKLY") return 7 * 24 * 60 * 60 * 1000;
    return 30 * 24 * 60 * 60 * 1000;
  }

  function getBlockingCap(agent: Agent, limit: Limit): Limit | undefined {
    if (limit.type !== "FIVE_HOUR") return undefined;
    return agent.limits.find(
      (other) =>
        (other.type === "WEEKLY" || other.type === "MONTHLY") &&
        other.status === "COOLING" &&
        other.nextResetAt &&
        new Date(other.nextResetAt).getTime() > nowMs
    );
  }

  const heroResetMs = selectedEntry?.limit.nextResetAt
    ? new Date(selectedEntry.limit.nextResetAt).getTime()
    : null;
  const heroIsReady =
    !selectedEntry ||
    selectedEntry.limit.status === "READY" ||
    !heroResetMs ||
    heroResetMs <= nowMs;
  const heroBlockingCap =
    selectedEntry && heroIsReady ? getBlockingCap(selectedEntry.agent, selectedEntry.limit) : undefined;
  const heroUnavailable = Boolean(heroBlockingCap);
  const heroRemainingMs = heroResetMs && !heroIsReady ? Math.max(0, heroResetMs - nowMs) : 0;
  const heroSpanMs = selectedEntry ? getSpanMs(selectedEntry.limit) : 5 * 3600_000;
  const heroRemainingRatio = heroIsReady
    ? 0
    : Math.max(0, Math.min(1, heroRemainingMs / heroSpanMs));
  const heroRemainingPct = heroIsReady
    ? 0
    : Math.max(0, Math.min(100, heroRemainingRatio * 100));
  const heroSoon = Boolean(selectedEntry) && !heroIsReady && heroRemainingMs <= 30 * 60_000;

  const lockout7dMins = analytics?.totalLockoutMinutes7d ?? 0;
  const lockout7dLabel =
    lockout7dMins >= 60
      ? `${Math.floor(lockout7dMins / 60)}h ${lockout7dMins % 60}m`
      : `${lockout7dMins}m`;

  return (
    <PageReveal loading={loading} skeleton={<DashboardSkeleton />} className="space-y-4 sm:space-y-6">
      <section className="rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-4 sm:rounded-[20px] sm:p-6">
        <div className="flex w-full items-center justify-between gap-2">
          <h1 className="text-[length:var(--mobile-title)] font-semibold tracking-tight sm:text-[22px]">
            Dashboard
          </h1>
          {isCustomSelection && defaultEntry ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              className="h-7 shrink-0 text-[12px] sm:text-[13px]"
              onClick={() => setSelectedTimerId(defaultEntry.limit.id)}
            >
              <AnimatedIcon kind="arrow-left" className="size-3" />
              Back to next
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col items-center justify-between gap-[var(--mobile-gap)] sm:gap-6 lg:flex-row">
          <div className="w-full min-w-0 space-y-3 sm:space-y-5 lg:max-w-xl">
            {selectedEntry ? (
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-start gap-2.5">
                  <AgentLogo
                    name={selectedEntry.agent.name}
                    logoUrl={selectedEntry.agent.logoUrl}
                    presetKey={selectedEntry.agent.presetKey}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-[16px] font-semibold text-foreground">
                        {selectedEntry.agent.name}
                      </span>
                      <Badge className="h-6 text-[12px] sm:h-auto sm:text-[13px]">
                        {formatLimitTypeLabel(selectedEntry.limit.type)}
                      </Badge>
                      <Badge
                        variant={
                          heroUnavailable
                            ? "soon"
                            : heroIsReady
                              ? "ready"
                              : heroSoon
                                ? "soon"
                                : "outline"
                        }
                        className="h-6 text-[12px] sm:h-auto sm:text-[13px]"
                      >
                        {heroUnavailable
                          ? "Not available"
                          : heroIsReady
                            ? "Ready"
                            : heroSoon
                              ? "Soon"
                              : "Cooling"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted-foreground sm:text-[13px]">
                      {selectedEntry.limit.scope}
                      {heroBlockingCap
                        ? ` · Blocked by ${formatLimitTypeLabel(heroBlockingCap.type)}`
                        : !heroIsReady
                          ? ` · Resets ${formatLocalDateTime(selectedEntry.limit.nextResetAt, prefs.timezone)}`
                          : " · Available now"}
                    </p>
                  </div>
                </div>

                <CountdownGauge
                  remainingRatio={heroRemainingRatio}
                  isSoon={heroSoon || heroUnavailable}
                  isReady={heroIsReady && !heroUnavailable}
                  size="hero"
                  className="w-full"
                >
                  <div className="space-y-2">
                    <p className="font-mono text-[26px] font-semibold tracking-tight tabular-nums text-foreground sm:text-[32px]">
                      <RollingNumber
                        text={
                          heroUnavailable
                            ? "Not available"
                            : heroIsReady
                              ? "Ready now"
                              : formatCountdown(selectedEntry.limit.nextResetAt, nowMs)
                        }
                      />
                    </p>
                    <div className="mx-auto h-1.5 w-44 max-w-full overflow-hidden rounded-full bg-secondary sm:mx-0 sm:w-52">
                      <motion.div
                        className={cn(
                          "h-full rounded-full",
                          heroUnavailable
                            ? "bg-soon"
                            : heroIsReady
                              ? "bg-ready"
                              : heroSoon
                                ? "bg-soon"
                                : "bg-primary"
                        )}
                        animate={{ width: `${heroRemainingPct}%` }}
                        transition={{ duration: 0.35, ease: MOTION_EASE.out }}
                      />
                    </div>
                  </div>
                </CountdownGauge>

                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={selectedEntry.limit.alertsEnabled ? "secondary" : "outline"}
                      disabled={togglingLimitId === selectedEntry.limit.id}
                      className="h-9 min-w-0 px-2 text-[12px] sm:h-8 sm:px-3 sm:text-[13px]"
                      onClick={() => handleToggleAlerts(selectedEntry.agent, selectedEntry.limit)}
                    >
                      <AnimatedIcon
                        kind={selectedEntry.limit.alertsEnabled ? "bell" : "bell-off"}
                        active={selectedEntry.limit.alertsEnabled}
                        className="size-3.5 shrink-0"
                      />
                      <span className="truncate">
                        {selectedEntry.limit.alertsEnabled ? "Alerts on" : "Alert me"}
                      </span>
                    </Button>

                    <div ref={windowMenuRef} className="relative min-w-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-expanded={windowMenuOpen}
                        aria-haspopup="menu"
                        className="h-9 w-full min-w-0 justify-between gap-1 px-2 text-[12px] sm:h-8 sm:w-auto sm:px-3 sm:text-[13px]"
                        onClick={() => {
                          setUpNextMenuOpen(false);
                          setWindowMenuOpen((prev) => !prev);
                        }}
                      >
                        <span className="truncate">
                          {formatLimitTypeLabel(selectedEntry.limit.type)}
                        </span>
                        <AnimatedIcon kind="chevron-down" className="size-3.5 shrink-0" />
                      </Button>

                      <AnimatePresence>
                        {windowMenuOpen ? (
                          <motion.div
                            role="menu"
                            aria-label="Available windows"
                            variants={POPOVER_VARIANTS}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="absolute top-10 left-0 z-50 w-60 overflow-hidden rounded-[12px] border border-border bg-popover p-1 text-popover-foreground shadow-lg"
                          >
                            <p className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                              {selectedEntry.agent.name} windows
                            </p>
                            {selectedAgentLimits.map((lim) => {
                              const limResetMs = lim.nextResetAt
                                ? new Date(lim.nextResetAt).getTime()
                                : null;
                              const limReady =
                                lim.status === "READY" || !limResetMs || limResetMs <= nowMs;
                              const limBlocked =
                                limReady && Boolean(getBlockingCap(selectedEntry.agent, lim));
                              const isSel = lim.id === selectedEntry.limit.id;
                              return (
                                <button
                                  key={lim.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTimerId(lim.id);
                                    setWindowMenuOpen(false);
                                  }}
                                  className={cn(
                                    "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] transition-colors hover:bg-secondary",
                                    isSel && "bg-primary/10 font-medium text-primary"
                                  )}
                                >
                                  <span className="min-w-0 truncate">
                                    {formatLimitTypeLabel(lim.type)} · {lim.scope}
                                  </span>
                                  <span
                                    className={cn(
                                      "shrink-0 text-[11px]",
                                      limBlocked
                                        ? "text-soon"
                                        : limReady
                                          ? "text-ready"
                                          : "text-muted-foreground"
                                    )}
                                  >
                                    {limBlocked
                                      ? "Blocked"
                                      : limReady
                                        ? "Ready"
                                        : formatCountdownNoSeconds(lim.nextResetAt, nowMs)}
                                  </span>
                                </button>
                              );
                            })}
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    <Link href={`/agents/${selectedEntry.agent.id}`} className="min-w-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-9 w-full min-w-0 px-2 text-[12px] sm:h-8 sm:px-3 sm:text-[13px]"
                      >
                        <AnimatedIcon kind="edit" className="size-3.5 shrink-0" />
                        <span className="truncate">Edit</span>
                      </Button>
                    </Link>

                    <Link href="/agents/new" className="col-span-3 w-full sm:col-span-1 sm:w-auto">
                      <Button size="sm" className="h-9 w-full text-[13px] sm:h-8 sm:w-auto">
                        <AnimatedIcon kind="plus" className="size-4 shrink-0" />
                        Add timer
                      </Button>
                    </Link>
                  </div>

                  <div className="flex flex-nowrap items-center gap-2 pt-0.5">
                    {allTimers.length > 0 ? (
                      <div ref={upNextMenuRef} className="relative min-w-0 flex-1 sm:max-w-[260px]">
                        {(() => {
                          const nextPreview = upNextChips[0] ?? selectedEntry;
                          return (
                            <button
                              type="button"
                              aria-expanded={upNextMenuOpen}
                              aria-haspopup="menu"
                              onClick={() => {
                                setWindowMenuOpen(false);
                                setUpNextMenuOpen((prev) => !prev);
                              }}
                              className="flex h-8 w-full min-w-0 items-center justify-between gap-1.5 rounded-[10px] border border-border bg-secondary/50 px-2.5 text-left text-[12px] transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                <AgentLogo
                                  name={nextPreview.agent.name}
                                  logoUrl={nextPreview.agent.logoUrl}
                                  presetKey={nextPreview.agent.presetKey}
                                  size="sm"
                                />
                                <span className="truncate font-medium text-foreground">
                                  Up next: {nextPreview.agent.name} · {nextPreview.limit.scope}
                                </span>
                              </span>
                              <AnimatedIcon
                                kind="chevron-down"
                                className="size-3.5 shrink-0 text-muted-foreground"
                              />
                            </button>
                          );
                        })()}

                        <AnimatePresence>
                          {upNextMenuOpen ? (
                            <motion.div
                              role="menu"
                              aria-label="Select agent timer"
                              variants={POPOVER_VARIANTS}
                              initial="initial"
                              animate="animate"
                              exit="exit"
                              className="absolute top-9 left-0 z-50 max-h-64 w-72 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-[12px] border border-border bg-popover p-1 text-popover-foreground shadow-lg"
                            >
                              <p className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                Switch timer ({allTimers.length})
                              </p>
                              {allTimers.map(({ agent, limit }) => {
                                const rMs = limit.nextResetAt
                                  ? new Date(limit.nextResetAt).getTime()
                                  : null;
                                const isLimReady =
                                  limit.status === "READY" || !rMs || rMs <= nowMs;
                                const isLimBlocked =
                                  isLimReady && Boolean(getBlockingCap(agent, limit));
                                const isSel = limit.id === selectedEntry.limit.id;
                                return (
                                  <button
                                    key={limit.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedTimerId(limit.id);
                                      setUpNextMenuOpen(false);
                                    }}
                                    className={cn(
                                      "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] transition-colors hover:bg-secondary",
                                      isSel && "bg-primary/10 font-medium text-primary"
                                    )}
                                  >
                                    <span className="flex min-w-0 items-center gap-2">
                                      <AgentLogo
                                        name={agent.name}
                                        logoUrl={agent.logoUrl}
                                        presetKey={agent.presetKey}
                                        size="sm"
                                      />
                                      <span className="min-w-0 truncate">
                                        {agent.name} · {limit.scope} (
                                        {formatLimitTypeLabel(limit.type)})
                                      </span>
                                    </span>
                                    <span
                                      className={cn(
                                        "shrink-0 text-[11px]",
                                        isLimBlocked
                                          ? "text-soon"
                                          : isLimReady
                                            ? "text-ready"
                                            : "text-muted-foreground"
                                      )}
                                    >
                                      {isLimBlocked
                                        ? "Blocked"
                                        : isLimReady
                                          ? "Ready"
                                          : formatCountdownNoSeconds(limit.nextResetAt, nowMs)}
                                    </span>
                                  </button>
                                );
                              })}
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
                    ) : null}

                    {selectedEntry.limit.type === "FIVE_HOUR" ? (
                      <Tooltip
                        content={
                          heroUnavailable
                            ? "Blocked by active Weekly/Monthly limit"
                            : !heroIsReady
                              ? "Available once the current timer finishes"
                              : "Start 5-hour cooldown"
                        }
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!heroIsReady || heroUnavailable}
                          className="h-8 shrink-0 px-2.5 text-[12px] whitespace-nowrap sm:text-[13px]"
                          onClick={() => setStartTarget(selectedEntry)}
                        >
                          <AnimatedIcon kind="flame" className="size-3.5 text-soon" />
                          {heroUnavailable ? "Blocked" : "I hit my limit"}
                        </Button>
                      </Tooltip>
                    ) : (
                      <Tooltip
                        content={
                          !heroIsReady
                            ? "Available once the current timer finishes"
                            : "Set next reset date & time"
                        }
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!heroIsReady}
                          className="h-8 shrink-0 px-2.5 text-[12px] whitespace-nowrap sm:text-[13px]"
                          onClick={() => {
                            setFixedHitTarget(selectedEntry);
                            setFixedResetValue(defaultFixedResetInput(selectedEntry.limit));
                          }}
                        >
                          <AnimatedIcon kind="flame" className="size-3.5 text-soon" />I hit my limit
                        </Button>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="hidden sm:block">
            <ResetDial
              mode="dashboard"
              agents={agents}
              nowMs={nowMs}
              timezone={prefs.timezone}
              selectedId={selectedEntry?.limit.id ?? null}
              onSelect={(limitId) => setSelectedTimerId(limitId)}
            />
          </div>
        </div>
      </section>

      <section
        aria-label="Key timer statistics"
        className="grid grid-cols-2 gap-[var(--mobile-gap)] lg:grid-cols-4"
      >
        <div className="min-h-[88px] rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)]">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground sm:text-[13px]">
            <span>Available now</span>
            <Tooltip content="Count of tracked model limits currently in READY state.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[length:var(--mobile-stat)] font-semibold tabular-nums text-ready sm:text-[28px]">
            <RollingNumber value={readyItems.length} />
          </p>
        </div>

        <div className="min-h-[88px] rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)]">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground sm:text-[13px]">
            <span>Cooling down</span>
            <Tooltip content="Count of active limits currently counting down to reset.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[length:var(--mobile-stat)] font-semibold tabular-nums text-primary sm:text-[28px]">
            <RollingNumber value={coolingItems.length} />
          </p>
        </div>

        <div className="min-h-[88px] rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)]">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground sm:text-[13px]">
            <span>Limits hit (7d)</span>
            <Tooltip content="Recorded limit hits and window starts in the last 7 days vs the previous 7 days.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 sm:gap-2">
            <p className="font-mono text-[length:var(--mobile-stat)] font-semibold tabular-nums text-foreground sm:text-[28px]">
              <RollingNumber value={analytics?.limitsHit7d ?? 0} />
            </p>
            {analytics && analytics.limitsHitDelta !== 0 ? (
              <span
                className={cn(
                  "truncate text-[12px] font-medium tabular-nums",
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

        <div className="min-h-[88px] rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)]">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground sm:text-[13px]">
            <span>Locked out (7d)</span>
            <Tooltip content="Total time spent locked out over the last 7 days, merging overlapping cooldowns.">
              <AnimatedIcon kind="info" className="size-3.5" />
            </Tooltip>
          </div>
          <p className="mt-1 font-mono text-[length:var(--mobile-stat)] font-semibold tabular-nums text-foreground sm:text-[28px]">
            <RollingNumber text={lockout7dLabel} />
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
        selectedLimitId={selectedEntry?.limit.id ?? null}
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
            <span className="max-w-full break-words text-[12px] text-muted-foreground sm:text-[13px]">
              Timezone: {prefs.timezone}
            </span>
          </div>

          <AnimatedList className="divide-y divide-border rounded-[var(--mobile-card-radius)] border border-border bg-card overflow-visible sm:rounded-[20px]">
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
                    "group/timer relative flex flex-col gap-2.5 p-3.5 transition-[background-color,transform] duration-150 hover:bg-secondary/40 active:scale-[0.995] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3 md:hover:[transform:perspective(800px)_rotateX(1deg)]",
                    selectedEntry?.limit.id === limit.id &&
                      "bg-primary/10 ring-1 ring-inset ring-primary/40"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTimerId(limit.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-none sm:items-center sm:gap-3"
                  >
                    <CountdownGauge
                      size="sm"
                      className="mt-0.5 inline-flex shrink-0 sm:mt-0"
                      isReady={isReady}
                      isSoon={soon}
                      remainingRatio={
                        isReady || !resetMs
                          ? 0
                          : Math.max(0, Math.min(1, (resetMs - nowMs) / getSpanMs(limit)))
                      }
                    />
                    <ResetReadyPulse ready={isReady}>
                      <AgentLogo
                        name={agent.name}
                        logoUrl={agent.logoUrl}
                        presetKey={agent.presetKey}
                        size="sm"
                      />
                    </ResetReadyPulse>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[14px] font-medium text-foreground">
                          {agent.name}
                        </span>
                        <Badge className="h-5 px-2 text-[11px] sm:h-auto sm:text-[12px]">
                          {formatLimitTypeLabel(limit.type)}
                        </Badge>
                        {blockedByHigherCap ? (
                          <Tooltip
                            content={`Your 5-hour window is ready, but usage is paused until ${formatLimitTypeLabel(
                              blockedByHigherCap.type
                            ).toLowerCase()} resets.`}
                          >
                            <Badge variant="soon" className="h-5 px-2 text-[11px] sm:h-auto sm:text-[12px]">
                              Not available
                            </Badge>
                          </Tooltip>
                        ) : isReady ? (
                          <Badge variant="ready" className="h-5 px-2 text-[11px] sm:h-auto sm:text-[12px]">
                            Ready
                          </Badge>
                        ) : null}
                        {soon ? (
                          <Badge variant="soon" className="h-5 px-2 text-[11px] sm:h-auto sm:text-[12px]">
                            Soon
                          </Badge>
                        ) : null}
                        {today ? (
                          <Badge variant="outline" className="h-5 px-2 text-[11px] sm:h-auto sm:text-[12px]">
                            Today
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-[12px] text-muted-foreground transition-colors group-hover/timer:text-foreground sm:truncate sm:text-[13px]">
                        {limit.scope}
                        {blockedByHigherCap ? (
                          <span className="text-soon">
                            {" · "}Blocked by {formatLimitTypeLabel(blockedByHigherCap.type)}
                          </span>
                        ) : !isReady ? (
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
                  </button>

                  <div className="flex w-full items-center justify-between gap-2 pl-9 sm:w-auto sm:justify-end sm:pl-0">
                    {!isReady ? (
                      <span
                        className={`font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap sm:mr-1 sm:text-[14px] ${
                          soon ? "text-soon" : "text-foreground"
                        }`}
                      >
                        <RollingNumber text={formatCountdownNoSeconds(limit.nextResetAt, nowMs)} />
                      </span>
                    ) : (
                      <span className="text-[12px] font-medium text-muted-foreground sm:hidden">
                        {blockedByHigherCap ? "Unavailable" : "Available"}
                      </span>
                    )}

                    <div className="relative flex items-center gap-0.5 rounded-[10px] border border-border bg-secondary/40 p-0.5">
                      {(() => {
                        const canStart =
                          limit.type === "FIVE_HOUR" && isReady && !blockedByHigherCap;
                        const playTooltip =
                          limit.type !== "FIVE_HOUR"
                            ? `${formatLimitTypeLabel(limit.type)} quotas reset on schedule`
                            : blockedByHigherCap
                              ? `Disabled while ${formatLimitTypeLabel(
                                  blockedByHigherCap.type
                                ).toLowerCase()} limit is cooling`
                              : !isReady
                                ? "5-hour window is already running"
                                : "Start 5-hour window";
                        return (
                          <Tooltip content={playTooltip}>
                            <Button
                              type="button"
                              size="icon-xs"
                              variant="ghost"
                              disabled={!canStart}
                              aria-label="Start 5-hour window"
                              className="size-7"
                              onClick={() => setStartTarget({ agent, limit })}
                            >
                              <AnimatedIcon
                                kind="play"
                                className={cn(
                                  "size-3.5",
                                  canStart ? "text-ready" : "text-muted-foreground/40"
                                )}
                              />
                            </Button>
                          </Tooltip>
                        );
                      })()}
                      <Tooltip content={limit.alertsEnabled ? "Mute alerts" : "Enable alerts"}>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={togglingLimitId === limit.id}
                          aria-label={limit.alertsEnabled ? "Mute alerts" : "Enable alerts"}
                          className="size-7"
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

                      <div className="relative" data-kebab-menu>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`More actions for ${agent.name}`}
                          aria-expanded={openKebabId === limit.id}
                          aria-haspopup="menu"
                          className="size-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenKebabId((prev) => (prev === limit.id ? null : limit.id));
                          }}
                        >
                          <MoreVertical className="size-3.5" />
                        </Button>

                        <AnimatePresence>
                          {openKebabId === limit.id ? (
                            <motion.div
                              role="menu"
                              aria-label={`${agent.name} actions`}
                              variants={POPOVER_VARIANTS}
                              initial="initial"
                              animate="animate"
                              exit="exit"
                              className="absolute right-0 bottom-8 z-50 w-36 overflow-hidden rounded-[12px] border border-border bg-popover p-1 text-popover-foreground shadow-lg"
                            >
                              <Link
                                href={`/agents/${agent.id}`}
                                role="menuitem"
                                onClick={() => setOpenKebabId(null)}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[13px] transition-colors hover:bg-secondary"
                              >
                                <AnimatedIcon kind="edit" className="size-3.5" />
                                Edit
                              </Link>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenKebabId(null);
                                  setDeleteTarget(agent);
                                }}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-destructive transition-colors hover:bg-destructive/10"
                              >
                                <AnimatedIcon kind="trash" className="size-3.5" />
                                Delete
                              </button>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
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
            ? `Start the ${startTarget.limit.scope} cooldown timer for ${startTarget.agent.name} now? This countdown cannot be undone once started.`
            : ""
        }
        confirmLabel="Yes, start window"
        loading={starting}
        onConfirm={handleStartConfirm}
        onOpenChange={(open) => {
          if (!open && !starting) setStartTarget(null);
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
              ).toLowerCase()} reset time for ${fixedHitTarget.agent.name}? This countdown cannot be undone.`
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
