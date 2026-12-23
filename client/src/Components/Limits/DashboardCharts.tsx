"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { formatLimitTypeLabel, formatLocalDateTime } from "@/Lib/Limits/Format";
import { cn } from "@/Lib/Utils";
import type { Agent, HistoryAnalytics, HistoryEventType, Notification } from "@/Types/Contract";

const STACK_COLORS = ["#2452f5", "#3b82f6", "#60a5fa", "#5bb8ff", "#16a34a", "#f59e0b"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatLockoutHours(mins: number): string {
  if (mins <= 0) return "0m";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function DashboardCharts({
  analytics,
  agents,
  notifications,
  nowMs,
  timezone,
  days,
  onDaysChange,
}: {
  analytics: HistoryAnalytics | null;
  agents: Agent[];
  notifications: Notification[];
  nowMs: number;
  timezone: string;
  days: 7 | 30;
  onDaysChange: (next: 7 | 30) => void;
}) {
  const [eventFilter, setEventFilter] = useState<"ALL" | HistoryEventType>("ALL");
  const [agentFilter, setAgentFilter] = useState<string>("ALL");

  const dailyData = useMemo(() => {
    if (!analytics) return [];
    return analytics.dailyStacked.map((d) => ({
      label: d.label,
      total: d.total,
      ...d.byAgent,
    }));
  }, [analytics]);

  const upcoming7Days = useMemo(() => {
    const endMs = nowMs + 7 * 24 * 60 * 60 * 1000;
    const buckets = new Map<string, { label: string; count: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(nowMs + i * 24 * 60 * 60 * 1000);
      const key = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
      const label = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "short",
        month: "numeric",
        day: "numeric",
      }).format(d);
      buckets.set(key, { label, count: 0 });
    }
    for (const agent of agents) {
      for (const limit of agent.limits) {
        if (limit.status === "COOLING" && limit.nextResetAt) {
          const t = new Date(limit.nextResetAt).getTime();
          if (t >= nowMs && t <= endMs) {
            const key = new Intl.DateTimeFormat("en-CA", {
              timeZone: timezone,
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }).format(new Date(t));
            const b = buckets.get(key);
            if (b) b.count += 1;
          }
        }
      }
    }
    return Array.from(buckets.values());
  }, [agents, nowMs, timezone]);

  const hasHitData = Boolean(analytics && analytics.dailyStacked.some((d) => d.total > 0));
  const hasLockoutData = Boolean(analytics && analytics.lockoutByGroup.length > 0);
  const hasUpcoming = upcoming7Days.some((d) => d.count > 0);

  const heatmapMax = useMemo(() => {
    if (!analytics) return 0;
    let m = 0;
    for (const row of analytics.heatmap) {
      for (const cell of row) {
        if (cell > m) m = cell;
      }
    }
    return m;
  }, [analytics]);

  const filteredEvents = useMemo(() => {
    const base = analytics?.events ?? [];
    return base.filter((ev) => {
      if (eventFilter !== "ALL" && ev.eventType !== eventFilter) return false;
      if (agentFilter !== "ALL" && ev.agentName !== agentFilter) return false;
      return true;
    });
  }, [analytics, eventFilter, agentFilter]);

  function handleExportCsv() {
    const headers = [
      "Occurred At",
      "Agent",
      "Model Group",
      "Window Type",
      "Event Type",
      "Next Reset At",
      "Duration (mins)",
    ];
    const rows = filteredEvents.map((ev) => [
      formatLocalDateTime(ev.occurredAt, timezone),
      ev.agentName,
      ev.modelGroup,
      formatLimitTypeLabel(ev.windowType),
      ev.eventType,
      ev.nextResetAt ? formatLocalDateTime(ev.nextResetAt, timezone) : "",
      ev.durationMins != null ? String(ev.durationMins) : "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `idledesk-activity-${days}d.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-semibold">Usage & Reset History</h2>
            <Tooltip content="Charts are built only from timer starts, limit hits, edits, resets, and alerts you record in IdleDesk.">
              <AnimatedIcon kind="info" className="size-4 text-muted-foreground" />
            </Tooltip>
          </div>
          <p className="text-[13px] text-muted-foreground">
            IdleDesk only knows what you record here—no estimated or synthetic usage.
          </p>
        </div>

        <div className="inline-flex rounded-[12px] border border-border bg-secondary p-0.5 text-[12px]">
          <button
            type="button"
            onClick={() => onDaysChange(7)}
            className={cn(
              "rounded-[10px] px-3 py-1 font-medium transition-colors",
              days === 7 ? "bg-background text-foreground" : "text-muted-foreground"
            )}
          >
            7 days
          </button>
          <button
            type="button"
            onClick={() => onDaysChange(30)}
            className={cn(
              "rounded-[10px] px-3 py-1 font-medium transition-colors",
              days === 30 ? "bg-background text-foreground" : "text-muted-foreground"
            )}
          >
            30 days
          </button>
        </div>
      </div>

      {analytics && analytics.insights.length > 0 ? (
        <div className="rounded-[16px] border border-border bg-secondary/40 px-4 py-3 text-[13px] text-foreground space-y-1">
          {analytics.insights.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-[var(--mobile-gap)] sm:gap-4 lg:grid-cols-2">
        <section className="min-w-0 w-full overflow-hidden rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-3 sm:rounded-[20px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold">Limits hit per day</h3>
            <Tooltip
              content={`Stacked daily count of limits hit or started over the last ${days} days in ${timezone}.`}
            >
              <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>

          {hasHitData && analytics ? (
            <>
              <p className="sr-only">
                Limits hit over the last {days} days:{" "}
                {analytics.dailyStacked.reduce((s, d) => s + d.total, 0)} total events across{" "}
                {analytics.agentNames.join(", ")}.
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} />
                    <RechartsTooltip
                      cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                      wrapperStyle={{ zIndex: 20, maxWidth: "calc(100% - 16px)", pointerEvents: "none" }}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--popover)",
                        color: "var(--popover-foreground)",
                        fontSize: "12px",
                      }}
                    />
                    {analytics.agentNames.map((agentName, idx) => (
                      <Bar
                        key={agentName}
                        dataKey={agentName}
                        stackId="hits"
                        fill={STACK_COLORS[idx % STACK_COLORS.length]}
                        radius={[3, 3, 0, 0]}
                        animationDuration={400}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-[14px] border border-dashed border-border p-4 text-center">
              <p className="text-[13px] font-medium">No limit hits recorded yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Start a 5-hour window or log a weekly/monthly reset to populate this chart.
              </p>
              <Link href="/agents/new" className="mt-3">
                <Button size="xs" variant="outline">
                  <AnimatedIcon kind="plus" className="size-3" />
                  Add timer
                </Button>
              </Link>
            </div>
          )}
        </section>

        <section className="min-w-0 w-full overflow-hidden rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-3 sm:rounded-[20px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold">Weekday & hour heatmap</h3>
            <Tooltip content={`Shows which hours and weekdays you hit limits in ${timezone}.`}>
              <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>

          {hasHitData && analytics ? (
            <>
              <p className="sr-only">
                Weekday and hour heatmap showing limit-hit density across 7 days and 24 hours.
              </p>
              <div className="w-full max-w-full overflow-x-auto pb-1">
                <div className="min-w-[300px] space-y-1">
                  <div className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-0.5 text-[10px] text-muted-foreground">
                    <span />
                    {Array.from({ length: 24 }, (_, h) => (
                      <span key={h} className="text-center">
                        {h % 6 === 0 ? h : ""}
                      </span>
                    ))}
                  </div>
                  {analytics.heatmap.map((row, dayIdx) => (
                    <div
                      key={WEEKDAYS[dayIdx]}
                      className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] items-center gap-0.5"
                    >
                      <span className="text-[11px] text-muted-foreground">{WEEKDAYS[dayIdx]}</span>
                      {row.map((count, hourIdx) => {
                        const alpha = heatmapMax > 0 ? count / heatmapMax : 0;
                        return (
                          <Tooltip
                            key={hourIdx}
                            content={`${WEEKDAYS[dayIdx]} ${hourIdx}:00 — ${count} hit${
                              count === 1 ? "" : "s"
                            }`}
                          >
                            <div
                              className="h-4 rounded-[3px] border border-border/40 transition-colors"
                              style={{
                                backgroundColor:
                                  count === 0
                                    ? "var(--secondary)"
                                    : `color-mix(in oklab, #2452f5 ${Math.round(
                                        25 + alpha * 75
                                      )}%, transparent)`,
                              }}
                            />
                          </Tooltip>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-[14px] border border-dashed border-border p-4 text-center">
              <p className="text-[13px] font-medium">No timing patterns yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Your busiest hours and weekdays appear here as you record limit hits.
              </p>
            </div>
          )}
        </section>

        <section className="min-w-0 w-full overflow-hidden rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-3 sm:rounded-[20px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold">Time locked out by group</h3>
            <Tooltip content="Total minutes each agent and model group spent cooling down, with overlapping lockouts merged.">
              <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>

          {hasLockoutData && analytics ? (
            <>
              <p className="sr-only">
                Time locked out per group:{" "}
                {analytics.lockoutByGroup
                  .map((g) => `${g.key}: ${formatLockoutHours(g.minutes)}`)
                  .join("; ")}
                .
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.lockoutByGroup}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="key"
                      width={96}
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                      wrapperStyle={{ zIndex: 20, maxWidth: "calc(100% - 16px)", pointerEvents: "none" }}
                      formatter={(value) => formatLockoutHours(Number(value ?? 0))}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--popover)",
                        color: "var(--popover-foreground)",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="minutes"
                      fill="#2452f5"
                      radius={[0, 4, 4, 0]}
                      animationDuration={400}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-[14px] border border-dashed border-border p-4 text-center">
              <p className="text-[13px] font-medium">No cooldown durations recorded</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Lockout minutes accumulate as tracked timers run or reset.
              </p>
            </div>
          )}
        </section>

        <section className="min-w-0 w-full overflow-hidden rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-3 sm:rounded-[20px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold">Upcoming resets (next 7 days)</h3>
            <Tooltip content="Number of currently cooling timers scheduled to reset on each of the next 7 local days.">
              <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>

          {hasUpcoming ? (
            <>
              <p className="sr-only">
                Upcoming resets over the next 7 days:{" "}
                {upcoming7Days.map((d) => `${d.label}: ${d.count}`).join(", ")}.
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={upcoming7Days}
                    margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} />
                    <RechartsTooltip
                      cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                      wrapperStyle={{ zIndex: 20, maxWidth: "calc(100% - 16px)", pointerEvents: "none" }}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--popover)",
                        color: "var(--popover-foreground)",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="#16a34a"
                      radius={[4, 4, 0, 0]}
                      animationDuration={400}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-[14px] border border-dashed border-border p-4 text-center">
              <p className="text-[13px] font-medium">No upcoming resets scheduled</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Active 5-hour, weekly, or monthly cooldowns will appear here.
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-[var(--mobile-card-radius)] border border-border bg-card overflow-hidden sm:rounded-[20px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold">Recent activity & alerts</h3>
            <Tooltip content="Filter recorded timer events and export them as CSV.">
              <AnimatedIcon kind="info" className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <select
              aria-label="Filter by event type"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as "ALL" | HistoryEventType)}
              className="h-8 rounded-[10px] border border-border bg-background px-2.5 text-[12px]"
            >
              <option value="ALL">All events</option>
              <option value="LIMIT_HIT">Limit hit</option>
              <option value="RESET">Reset</option>
              <option value="ALERT_SENT">Alert sent</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <select
              aria-label="Filter by agent"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="h-8 rounded-[10px] border border-border bg-background px-2.5 text-[12px]"
            >
              <option value="ALL">All agents</option>
              {Array.from(new Set(agents.map((a) => a.name))).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={filteredEvents.length === 0}
              onClick={handleExportCsv}
            >
              <AnimatedIcon kind="download" className="size-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {filteredEvents.length === 0 && notifications.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-muted-foreground">
            No recorded activity yet. Start or edit a timer to begin logging history.
          </div>
        ) : (
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {filteredEvents.slice(0, 25).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Badge variant={ev.eventType === "RESET" ? "ready" : "outline"}>
                    {ev.eventType.replace("_", " ")}
                  </Badge>
                  <span className="font-medium text-foreground">{ev.agentName}</span>
                  <span className="text-muted-foreground">
                    {ev.modelGroup} · {formatLimitTypeLabel(ev.windowType)}
                  </span>
                </div>
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  {formatLocalDateTime(ev.occurredAt, timezone)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
