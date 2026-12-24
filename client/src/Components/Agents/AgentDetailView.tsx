"use client";

import { AgentDetailSkeleton } from "@/Components/Ui/PageSkeletons";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { RollingNumber } from "@/Components/Motion/RollingNumber";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { DateTimePicker } from "@/Components/Ui/DateTimePicker";
import { PageReveal } from "@/Components/Motion/MotionPrimitives";
import { Switch } from "@/Components/Ui/Switch";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import {
  formatCountdown,
  formatLimitTypeLabel,
  formatLocalDateTime,
} from "@/Lib/Limits/Format";
import type { Agent, Limit } from "@/Types/Contract";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function AgentDetailView({ agentId }: { agentId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startParam = searchParams.get("start");

  const [agent, setAgent] = useState<Agent | null>(null);
  const [timezone, setTimezone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [startLimit, setStartLimit] = useState<Limit | null>(null);
  const [editLimit, setEditLimit] = useState<Limit | null>(null);
  const [editTimeValue, setEditTimeValue] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmSaveTimeOpen, setConfirmSaveTimeOpen] = useState(false);
  const [pendingAlertToggle, setPendingAlertToggle] = useState<{
    limit: Limit;
    nextValue: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [agentRes, prefsRes] = await Promise.all([
          apiFetch(`/api/agents/${encodeURIComponent(agentId)}`),
          apiFetch("/api/preferences"),
        ]);
        if (!agentRes.ok) {
          throw new Error("Agent not found");
        }
        const agentData = (await agentRes.json()) as Agent;
        if (!active) return;
        setAgent(agentData);
        if (prefsRes.ok) {
          const prefs = (await prefsRes.json()) as { timezone?: string };
          if (prefs.timezone) setTimezone(prefs.timezone);
        }
        if (startParam) {
          const match = agentData.limits.find((l) => l.id === startParam);
          if (match) setStartLimit(match);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load agent");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [agentId, startParam]);

  async function handleStartConfirm() {
    if (!agent || !startLimit || busy) return;
    setBusy(true);
    try {
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(agent.id)}/limits/${encodeURIComponent(
          startLimit.id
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
      setAgent(updated);
      toast.success(`Started ${startLimit.scope} window`);
      setStartLimit(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start window");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTimeConfirm() {
    if (!agent || !editLimit) return;
    setBusy(true);
    try {
      const nextResetAt = editTimeValue ? new Date(editTimeValue).toISOString() : null;
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(agent.id)}/limits/${encodeURIComponent(editLimit.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextResetAt,
            alertsEnabled: editLimit.alertsEnabled,
          }),
        }
      );
      if (!res.ok) throw new Error("Could not update reset time");
      const updated = (await res.json()) as Agent;
      setAgent(updated);
      toast.success("Reset time updated");
      setConfirmSaveTimeOpen(false);
      setEditLimit(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update reset time");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleAlerts(limit: Limit, nextValue: boolean) {
    if (!agent) return;
    setBusy(true);
    try {
      const res = await apiFetch(
        `/api/agents/${encodeURIComponent(agent.id)}/limits/${encodeURIComponent(limit.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextResetAt: limit.nextResetAt,
            alertsEnabled: nextValue,
          }),
        }
      );
      if (!res.ok) throw new Error("Could not update alerts");
      const updated = (await res.json()) as Agent;
      setAgent(updated);
      setPendingAlertToggle(null);
      toast.success(nextValue ? "Alerts enabled" : "Alerts muted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update alerts");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!agent) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/agents/${encodeURIComponent(agent.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete agent");
      toast.success("Agent deleted");
      setDeleteOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete agent");
    } finally {
      setBusy(false);
    }
  }

  if (!loading && (error || !agent)) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <p className="text-sm font-medium text-destructive">{error ?? "Agent not found"}</p>
        <Link href="/dashboard" className="mt-4 inline-flex">
          <Button variant="outline" size="sm">
            Back to dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <PageReveal
      loading={loading}
      skeleton={<AgentDetailSkeleton />}
      className="mx-auto max-w-3xl space-y-4"
    >
      {agent ? (
        <>
          <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                aria-label="Back to dashboard"
              >
                <AnimatedIcon kind="arrow-left" className="size-4" />
              </Link>
              <AgentLogo
                name={agent.name}
                logoUrl={agent.logoUrl}
                presetKey={agent.presetKey}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-[18px] font-semibold tracking-tight text-foreground">
                    {agent.name}
                  </h1>
                  <Badge className="h-5 px-2 text-[11px]">{agent.plan}</Badge>
                </div>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Purchased {agent.purchaseDate.slice(0, 10)} · Timezone: {timezone}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <Link href={`/agents/${agent.id}/edit`} className="w-full sm:w-auto">
                <Button variant="outline" size="sm" className="h-8 w-full text-[13px] sm:w-auto">
                  <AnimatedIcon kind="edit" className="size-3.5" />
                  Edit agent
                </Button>
              </Link>
              <Button
                variant="destructive"
                size="sm"
                className="h-8 w-full text-[13px] sm:w-auto"
                onClick={() => setDeleteOpen(true)}
              >
                <AnimatedIcon kind="trash" className="size-3.5" />
                Delete
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-[12px] border border-border bg-secondary/40 px-3.5 py-2.5 text-[12px] text-muted-foreground">
            <AnimatedIcon kind="info" className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <p>
              5-hour windows start on demand when you hit a session limit. Weekly &amp; Monthly
              quotas follow fixed reset dates—if a higher cap is cooling, 5-hour sessions remain
              blocked until that cap resets.
            </p>
          </div>

          <div className="divide-y divide-border rounded-[16px] border border-border bg-card overflow-hidden">
            {agent.limits.map((limit) => {
              const resetMs = limit.nextResetAt ? new Date(limit.nextResetAt).getTime() : null;
              const isReady = limit.status === "READY" || !resetMs || resetMs <= nowMs;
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
                <div key={limit.id} className="p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[14px] font-medium text-foreground">
                          {limit.scope}
                        </span>
                        <Badge className="h-5 px-2 text-[11px]">
                          {formatLimitTypeLabel(limit.type)}
                        </Badge>
                        {blockedByHigherCap ? (
                          <Badge variant="soon" className="h-5 px-2 text-[11px]">
                            Not available
                          </Badge>
                        ) : isReady ? (
                          <Badge variant="ready" className="h-5 px-2 text-[11px]">
                            Ready
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-[12px] text-muted-foreground">
                        {blockedByHigherCap
                          ? `Blocked by ${formatLimitTypeLabel(blockedByHigherCap.type)} limit`
                          : isReady
                            ? "Available now"
                            : `Resets ${formatLocalDateTime(limit.nextResetAt, timezone)}`}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`font-mono text-[14px] font-semibold tabular-nums ${
                          blockedByHigherCap
                            ? "text-soon"
                            : isReady
                              ? "text-ready"
                              : "text-foreground"
                        }`}
                      >
                        {blockedByHigherCap ? (
                          "Unavailable"
                        ) : isReady ? (
                          "Ready"
                        ) : (
                          <RollingNumber text={formatCountdown(limit.nextResetAt, nowMs)} />
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {limit.type === "FIVE_HOUR" ? (
                        <Tooltip
                          content={
                            blockedByHigherCap
                              ? `Unavailable while ${formatLimitTypeLabel(
                                  blockedByHigherCap.type
                                ).toLowerCase()} limit is cooling`
                              : !isReady
                                ? "5-hour window is already running"
                                : "Start 5-hour cooldown now"
                          }
                        >
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={!isReady || Boolean(blockedByHigherCap)}
                            className="h-8 px-2.5 text-[12px]"
                            onClick={() => setStartLimit(limit)}
                          >
                            <AnimatedIcon kind="play" className="size-3" />
                            Start window
                          </Button>
                        </Tooltip>
                      ) : null}
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        className="h-8 px-2.5 text-[12px]"
                        onClick={() => {
                          setEditLimit(limit);
                          setEditTimeValue(toLocalInput(limit.nextResetAt));
                        }}
                      >
                        <AnimatedIcon kind="edit" className="size-3" />
                        Edit time
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
                      <span>Alerts</span>
                      <Switch
                        checked={limit.alertsEnabled}
                        onCheckedChange={(checked) =>
                          setPendingAlertToggle({ limit, nextValue: checked })
                        }
                        aria-label={`Toggle alerts for ${limit.scope}`}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <ConfirmDialog
            open={Boolean(startLimit)}
            title="Start 5-hour window?"
            description={
              startLimit
                ? `Start the ${startLimit.scope} window for ${agent.name} now? This countdown cannot be undone once started.`
                : ""
            }
            confirmLabel="Yes, start window"
            loading={busy}
            onConfirm={handleStartConfirm}
            onOpenChange={(open) => {
              if (!open && !busy) setStartLimit(null);
            }}
          />

          <ConfirmDialog
            open={deleteOpen}
            title={`Delete ${agent.name}?`}
            description="This removes the agent and all of its tracked reset timers."
            confirmLabel="Delete agent"
            destructive
            loading={busy}
            onConfirm={handleDeleteConfirm}
            onOpenChange={setDeleteOpen}
          />

          {editLimit ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-lg space-y-4">
                <h2 className="text-base font-semibold">Edit {editLimit.scope} reset time</h2>
                <DateTimePicker
                  value={editTimeValue}
                  clearable
                  placeholder="Pick next reset date & time..."
                  onChange={setEditTimeValue}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setEditLimit(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmSaveTimeOpen(true)}
                  >
                    {busy ? "Saving..." : "Save time"}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <ConfirmDialog
            open={confirmSaveTimeOpen}
            title="Update reset time?"
            description={editLimit ? `Confirm updating the reset time for ${editLimit.scope}?` : ""}
            confirmLabel="Yes, update"
            cancelLabel="No"
            loading={busy}
            onConfirm={handleSaveTimeConfirm}
            onOpenChange={setConfirmSaveTimeOpen}
          />

          <ConfirmDialog
            open={Boolean(pendingAlertToggle)}
            title={pendingAlertToggle?.nextValue ? "Enable alerts?" : "Mute alerts?"}
            description={
              pendingAlertToggle
                ? `Confirm ${pendingAlertToggle.nextValue ? "enabling" : "muting"} alerts for ${pendingAlertToggle.limit.scope}?`
                : ""
            }
            confirmLabel="Yes, update"
            cancelLabel="No"
            loading={busy}
            onConfirm={() => {
              if (pendingAlertToggle) {
                return handleToggleAlerts(pendingAlertToggle.limit, pendingAlertToggle.nextValue);
              }
            }}
            onOpenChange={(open) => {
              if (!open && !busy) setPendingAlertToggle(null);
            }}
          />
        </>
      ) : null}
    </PageReveal>
  );
}
