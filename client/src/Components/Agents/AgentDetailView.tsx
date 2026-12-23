"use client";

import { AgentDetailSkeleton } from "@/Components/Ui/PageSkeletons";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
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
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import { formatCountdown, formatLimitTypeLabel, formatLocalDateTime } from "@/Lib/Limits/Format";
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
    <PageReveal loading={loading} skeleton={<AgentDetailSkeleton />} className="space-y-6">
      {agent ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex size-8 items-center justify-center rounded-md border border-border hover:bg-muted"
                aria-label="Back to dashboard"
              >
                <AnimatedIcon kind="arrow-left" className="size-4" />
              </Link>
              <AgentLogo
                name={agent.name}
                logoUrl={agent.logoUrl}
                presetKey={agent.presetKey}
                size="lg"
              />
              <div>
                <h1 className="text-xl font-semibold tracking-tight">{agent.name}</h1>
                <p className="text-xs text-muted-foreground">
                  Plan: {agent.plan} · Purchased {agent.purchaseDate.slice(0, 10)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`/agents/${agent.id}/edit`}>
                <Button variant="outline" size="sm">
                  <AnimatedIcon kind="edit" className="size-3.5" />
                  Edit agent
                </Button>
              </Link>
              <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                <AnimatedIcon kind="trash" className="size-3.5" />
                Delete
              </Button>
            </div>
          </div>

          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {agent.limits.map((limit) => {
              const isReady = limit.status === "READY" && !limit.nextResetAt;
              return (
                <div key={limit.id} className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{limit.scope}</span>
                        <Badge>{formatLimitTypeLabel(limit.type)}</Badge>
                        {isReady ? <Badge variant="ready">Ready</Badge> : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {isReady
                          ? "Available now"
                          : `Resets ${formatLocalDateTime(limit.nextResetAt, timezone)}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatCountdown(limit.nextResetAt, nowMs)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      {limit.type === "FIVE_HOUR" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setStartLimit(limit)}
                        >
                          <AnimatedIcon kind="play" className="size-3.5" />
                          Start window
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditLimit(limit);
                          setEditTimeValue(toLocalInput(limit.nextResetAt));
                        }}
                      >
                        Edit time
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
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
              startLimit ? `Start the ${startLimit.scope} window for ${agent.name} now?` : ""
            }
            confirmLabel="Start window"
            loading={busy}
            onConfirm={handleStartConfirm}
            onOpenChange={(open) => {
              if (!open) setStartLimit(null);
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
