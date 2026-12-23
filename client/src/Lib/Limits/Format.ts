import type { LimitType } from "@/Types/Contract";

export function formatLimitTypeLabel(type: LimitType): string {
  switch (type) {
    case "FIVE_HOUR":
      return "5-hour";
    case "WEEKLY":
      return "Weekly";
    case "MONTHLY":
      return "Monthly";
  }
}

export function formatSecondsCountdown(totalSecondsInput: number): string {
  if (totalSecondsInput <= 0) return "Ready";
  const totalSeconds = Math.floor(totalSecondsInput);
  const months = Math.floor(totalSeconds / (30 * 86400));
  const days = Math.floor((totalSeconds % (30 * 86400)) / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (months > 0) {
    return `${months}mo ${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(
      2,
      "0"
    )}m ${String(seconds).padStart(2, "0")}s`;
  }
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(
      2,
      "0"
    )}m ${String(seconds).padStart(2, "0")}s`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  }
  return `${seconds}s`;
}

export function formatCountdownNoSeconds(targetIso: string | null, nowMs: number): string {
  if (!targetIso) return "Ready";
  const diffMs = new Date(targetIso).getTime() - nowMs;
  if (diffMs <= 0) return "Ready";

  const totalSeconds = Math.floor(diffMs / 1000);
  const months = Math.floor(totalSeconds / (30 * 86400));
  const days = Math.floor((totalSeconds % (30 * 86400)) / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (months > 0) {
    return `${months}mo ${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(
      2,
      "0"
    )}m`;
  }
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return "< 1m";
}

export function formatCountdown(targetIso: string | null, nowMs: number): string {
  if (!targetIso) return "Ready";
  const diffMs = new Date(targetIso).getTime() - nowMs;
  if (diffMs <= 0) return "Ready";
  return formatSecondsCountdown(Math.floor(diffMs / 1000));
}

export function isTodayInTimezone(
  targetIso: string | null,
  nowMs: number,
  timezone: string
): boolean {
  if (!targetIso) return false;
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date(targetIso)) === formatter.format(new Date(nowMs));
  } catch {
    const target = new Date(targetIso);
    const now = new Date(nowMs);
    return (
      target.getUTCFullYear() === now.getUTCFullYear() &&
      target.getUTCMonth() === now.getUTCMonth() &&
      target.getUTCDate() === now.getUTCDate()
    );
  }
}

export function isSoon(targetIso: string | null, nowMs: number, soonMinutes: number): boolean {
  if (!targetIso) return false;
  const diffMs = new Date(targetIso).getTime() - nowMs;
  return diffMs > 0 && diffMs <= soonMinutes * 60_000;
}

export function formatLocalDateTime(iso: string | null, timezone: string): string {
  if (!iso) return "Not scheduled";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}
