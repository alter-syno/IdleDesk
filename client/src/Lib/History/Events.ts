import { prisma } from "@/Lib/Database/Prisma";
import type {
  HistoryAnalytics,
  HistoryEventType,
  LimitType,
  TimerEventItem,
} from "@/Types/Contract";

export interface RecordTimerEventInput {
  userId: string;
  agentId: string;
  agentName: string;
  presetKey: string;
  limitId: string;
  modelGroup: string;
  windowType: LimitType;
  eventType: HistoryEventType;
  occurredAt?: Date;
  nextResetAt?: Date | null;
  durationMins?: number | null;
  dedupKey?: string | null;
}

export async function recordTimerEvent(input: RecordTimerEventInput): Promise<void> {
  try {
    await prisma.timerEvent.create({
      data: {
        userId: input.userId,
        agentId: input.agentId,
        agentName: input.agentName,
        presetKey: input.presetKey,
        limitId: input.limitId,
        modelGroup: input.modelGroup,
        windowType: input.windowType,
        eventType: input.eventType,
        occurredAt: input.occurredAt ?? new Date(),
        nextResetAt: input.nextResetAt ?? null,
        durationMins: input.durationMins ?? null,
        dedupKey: input.dedupKey ?? null,
      },
    });
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "P2002") {
      return;
    }
  }
}

function getLocalDateParts(date: Date, timezone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const rawHour = Number.parseInt(get("hour"), 10);
    return {
      dateKey: `${get("year")}-${get("month")}-${get("day")}`,
      label: `${get("month")}/${get("day")}`,
      weekday: weekdayMap[get("weekday")] ?? 0,
      hour: Number.isNaN(rawHour) ? 0 : rawHour % 24,
    };
  } catch {
    return {
      dateKey: date.toISOString().slice(0, 10),
      label: date.toISOString().slice(5, 10),
      weekday: date.getUTCDay(),
      hour: date.getUTCHours(),
    };
  }
}

function mergeLockoutMinutes(intervals: Array<[number, number]>): number {
  if (intervals.length === 0) return 0;
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  const totalMs = merged.reduce((sum, [s, e]) => sum + Math.max(0, e - s), 0);
  return Math.round(totalMs / 60_000);
}

export async function getUserHistoryAnalytics(
  userId: string,
  timezone: string,
  days: 7 | 30
): Promise<HistoryAnalytics> {
  const now = new Date();
  const nowMs = now.getTime();
  const lookbackDays = Math.max(days, 14);
  const since = new Date(nowMs - lookbackDays * 24 * 60 * 60 * 1000);

  const rows = await prisma.timerEvent.findMany({
    where: { userId, occurredAt: { gte: since } },
    orderBy: { occurredAt: "desc" },
    take: 500,
  });

  const events: TimerEventItem[] = rows.slice(0, 100).map((row) => ({
    id: row.id,
    agentId: row.agentId,
    agentName: row.agentName,
    presetKey: row.presetKey,
    limitId: row.limitId,
    modelGroup: row.modelGroup,
    windowType: row.windowType as LimitType,
    eventType: row.eventType as HistoryEventType,
    occurredAt: row.occurredAt.toISOString(),
    nextResetAt: row.nextResetAt ? row.nextResetAt.toISOString() : null,
    durationMins: row.durationMins,
  }));

  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
  const fourteenDaysAgoMs = nowMs - 14 * 24 * 60 * 60 * 1000;
  const periodStartMs = nowMs - days * 24 * 60 * 60 * 1000;

  const hitRows = rows.filter((r) => r.eventType === "LIMIT_HIT" || r.eventType === "STARTED");

  const limitsHit7d = hitRows.filter((r) => r.occurredAt.getTime() >= sevenDaysAgoMs).length;
  const limitsHitPrev7d = hitRows.filter((r) => {
    const t = r.occurredAt.getTime();
    return t >= fourteenDaysAgoMs && t < sevenDaysAgoMs;
  }).length;

  const lockoutIntervals7d: Array<[number, number]> = [];
  for (const r of hitRows) {
    const startMs = r.occurredAt.getTime();
    const endMs = r.nextResetAt
      ? r.nextResetAt.getTime()
      : r.durationMins
        ? startMs + r.durationMins * 60_000
        : startMs;
    const clippedStart = Math.max(sevenDaysAgoMs, startMs);
    const clippedEnd = Math.min(nowMs, endMs);
    if (clippedEnd > clippedStart) {
      lockoutIntervals7d.push([clippedStart, clippedEnd]);
    }
  }
  const totalLockoutMinutes7d = mergeLockoutMinutes(lockoutIntervals7d);

  const dayBuckets = new Map<
    string,
    { date: string; label: string; total: number; byAgent: Record<string, number> }
  >();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(nowMs - i * 24 * 60 * 60 * 1000);
    const parts = getLocalDateParts(d, timezone);
    dayBuckets.set(parts.dateKey, {
      date: parts.dateKey,
      label: parts.label,
      total: 0,
      byAgent: {},
    });
  }

  const periodHits = hitRows.filter((r) => r.occurredAt.getTime() >= periodStartMs);
  const agentNamesSet = new Set<string>();
  const heatmapGrid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  const lockoutMap = new Map<
    string,
    { agentName: string; modelGroup: string; intervals: Array<[number, number]> }
  >();
  const groupHitCount = new Map<string, number>();
  const hourCounts = Array(24).fill(0) as number[];

  for (const r of periodHits) {
    const parts = getLocalDateParts(r.occurredAt, timezone);
    agentNamesSet.add(r.agentName);
    const bucket = dayBuckets.get(parts.dateKey);
    if (bucket) {
      bucket.total += 1;
      bucket.byAgent[r.agentName] = (bucket.byAgent[r.agentName] ?? 0) + 1;
    }

    heatmapGrid[parts.weekday][parts.hour] += 1;
    hourCounts[parts.hour] += 1;

    const groupKey = `${r.agentName} · ${r.modelGroup}`;
    groupHitCount.set(groupKey, (groupHitCount.get(groupKey) ?? 0) + 1);

    const startMs = r.occurredAt.getTime();
    const endMs = r.nextResetAt
      ? r.nextResetAt.getTime()
      : r.durationMins
        ? startMs + r.durationMins * 60_000
        : startMs;
    const clippedStart = Math.max(periodStartMs, startMs);
    const clippedEnd = Math.min(nowMs, endMs);
    if (clippedEnd > clippedStart) {
      const existing = lockoutMap.get(groupKey) ?? {
        agentName: r.agentName,
        modelGroup: r.modelGroup,
        intervals: [],
      };
      existing.intervals.push([clippedStart, clippedEnd]);
      lockoutMap.set(groupKey, existing);
    }
  }

  const lockoutByGroup = Array.from(lockoutMap.entries())
    .map(([key, val]) => ({
      key,
      agentName: val.agentName,
      modelGroup: val.modelGroup,
      minutes: mergeLockoutMinutes(val.intervals),
    }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 8);

  const insights: string[] = [];
  if (periodHits.length >= 3) {
    const topGroup = Array.from(groupHitCount.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topGroup) {
      insights.push(
        `Over the last ${days} days, ${topGroup[0]} was your most frequently limited group (${topGroup[1]} hits).`
      );
    }
    let peakHour = 0;
    for (let h = 1; h < 24; h++) {
      if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;
    }
    if (hourCounts[peakHour] >= 2) {
      const h12 = peakHour % 12 === 0 ? 12 : peakHour % 12;
      const suffix = peakHour >= 12 ? "PM" : "AM";
      insights.push(
        `Your most common limit-hit hour in the last ${days} days is ${h12}:00 ${suffix} (${timezone}).`
      );
    }
  }

  return {
    days,
    timezone,
    limitsHit7d,
    limitsHitPrev7d,
    limitsHitDelta: limitsHit7d - limitsHitPrev7d,
    totalLockoutMinutes7d,
    agentNames: Array.from(agentNamesSet),
    dailyStacked: Array.from(dayBuckets.values()),
    heatmap: heatmapGrid,
    lockoutByGroup,
    insights,
    events,
  };
}
