"use client";

import { ArrowLeft, ArrowRight, Check, Upload } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { SlidingIndicator, SkeletonCrossfade } from "@/Components/Motion/MotionPrimitives";
import { Button } from "@/Components/Ui/Button";
import { ComboboxSelect } from "@/Components/Ui/ComboboxSelect";
import { DatePicker, DateTimePicker } from "@/Components/Ui/DateTimePicker";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { AgentWizardSkeleton } from "@/Components/Ui/PageSkeletons";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import { formatLimitTypeLabel } from "@/Lib/Limits/Format";
import { MOTION_DURATION, MOTION_EASE } from "@/Lib/Motion";
import type { Agent, LimitType, Preset } from "@/Types/Contract";

interface AgentWizardProps {
  mode: "create" | "edit";
  agentId?: string;
  cloudinaryEnabled: boolean;
}

interface LimitDraft {
  type: LimitType;
  scope: string;
  optional: boolean;
  enabled: boolean;
  resetLocal: string;
}

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toDateInput(iso: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return iso.slice(0, 10);
}

export function AgentWizard({ mode, agentId, cloudinaryEnabled }: AgentWizardProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(true);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetKey, setPresetKey] = useState("");
  const [planKey, setPlanKey] = useState("");
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timezone, setTimezone] = useState(() =>
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC"
  );
  const [limits, setLimits] = useState<LimitDraft[]>([]);
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [presetsRes, prefsRes, agentRes] = await Promise.all([
          apiFetch("/api/presets"),
          apiFetch("/api/preferences"),
          mode === "edit" && agentId
            ? apiFetch(`/api/agents/${encodeURIComponent(agentId)}`)
            : Promise.resolve(null),
        ]);
        if (!presetsRes.ok) throw new Error("Failed to load presets");
        const presetsData = (await presetsRes.json()) as Preset[];
        if (!active) return;
        setPresets(presetsData);

        if (prefsRes.ok) {
          const prefsData = (await prefsRes.json()) as { timezone?: string };
          if (prefsData.timezone) setTimezone(prefsData.timezone);
        }

        if (mode === "edit" && agentRes) {
          if (!agentRes.ok) throw new Error("Agent not found");
          const agent = (await agentRes.json()) as Agent;
          setPresetKey(agent.presetKey);
          setPlanKey(agent.plan);
          setName(agent.name);
          setLogoUrl(agent.logoUrl);
          setPurchaseDate(toDateInput(agent.purchaseDate));
          const preset = presetsData.find((p) => p.key === agent.presetKey) ?? presetsData[0];
          const plan = preset?.plans.find((pl) => pl.key === agent.plan) ?? preset?.plans[0];
          const planLimits = plan?.limits ?? [];
          setLimits(
            planLimits.map((pl) => {
              const existing = agent.limits.find((l) => l.type === pl.type && l.scope === pl.scope);
              return {
                type: pl.type,
                scope: pl.scope,
                optional: pl.optional,
                enabled: Boolean(existing) || !pl.optional,
                resetLocal: toLocalDateTimeInput(existing?.nextResetAt ?? null),
              };
            })
          );
        } else if (presetsData[0]) {
          const firstPreset = presetsData[0];
          const firstPlan = firstPreset.plans[0];
          setPresetKey(firstPreset.key);
          setPlanKey(firstPlan?.key ?? "");
          setName(firstPreset.label);
          setLogoUrl(firstPreset.logoUrl);
          setLimits(
            (firstPlan?.limits ?? []).map((pl) => ({
              type: pl.type,
              scope: pl.scope,
              optional: pl.optional,
              enabled: !pl.optional,
              resetLocal: "",
            }))
          );
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not load wizard");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [mode, agentId]);

  const selectedPreset = useMemo(
    () => presets.find((p) => p.key === presetKey) ?? null,
    [presets, presetKey]
  );
  const selectedPlan = useMemo(
    () => selectedPreset?.plans.find((pl) => pl.key === planKey) ?? null,
    [selectedPreset, planKey]
  );

  function handleSelectPreset(nextKey: string) {
    const preset = presets.find((p) => p.key === nextKey);
    if (!preset) return;
    setPresetKey(preset.key);
    const nextPlan = preset.plans[0];
    setPlanKey(nextPlan?.key ?? "");
    if (mode === "create") {
      setName(preset.key === "custom" ? "" : preset.label);
      setLogoUrl(preset.logoUrl);
    }
    setLimits(
      (nextPlan?.limits ?? []).map((pl) => ({
        type: pl.type,
        scope: pl.scope,
        optional: pl.optional,
        enabled: !pl.optional,
        resetLocal: "",
      }))
    );
  }

  function handleSelectPlan(nextPlanKey: string) {
    if (!selectedPreset) return;
    const plan = selectedPreset.plans.find((pl) => pl.key === nextPlanKey);
    if (!plan) return;
    setPlanKey(plan.key);
    setLimits(
      plan.limits.map((pl) => ({
        type: pl.type,
        scope: pl.scope,
        optional: pl.optional,
        enabled: !pl.optional,
        resetLocal: "",
      }))
    );
  }

  async function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Only PNG, JPEG, or WEBP images are allowed");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be 2 MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const sigRes = await apiFetch("/api/upload/signature", { method: "POST" });
      if (!sigRes.ok) throw new Error("Upload is unavailable");
      const sig = (await sigRes.json()) as {
        cloudName: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        allowedFormats: string;
        signature: string;
      };
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("folder", sig.folder);
      formData.append("allowed_formats", sig.allowedFormats);
      formData.append("signature", sig.signature);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`,
        { method: "POST", body: formData }
      );
      if (!res.ok) throw new Error("Upload failed");
      const uploaded = (await res.json()) as { secure_url?: string };
      if (!uploaded.secure_url) throw new Error("Missing image URL");
      setLogoUrl(uploaded.secure_url);
      toast.success("Logo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function validateStep3(): boolean {
    setValidationError(null);
    const activeLimits = limits.filter((l) => l.enabled);
    if (activeLimits.length === 0) {
      setValidationError("Enable at least one limit to track.");
      return false;
    }
    const now = Date.now();
    for (const lim of activeLimits) {
      if (lim.resetLocal) {
        const ms = new Date(lim.resetLocal).getTime();
        if (Number.isNaN(ms) || ms <= now) {
          setValidationError(`${lim.scope} reset time must be in the future.`);
          return false;
        }
      } else if (lim.type !== "FIVE_HOUR") {
        setValidationError(`${lim.scope} requires a future reset date and time.`);
        return false;
      }
    }
    return true;
  }

  async function handleConfirmSubmit() {
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        presetKey,
        plan: planKey,
        logoUrl,
        purchaseDate: new Date(`${purchaseDate}T00:00:00.000Z`).toISOString(),
        limits: limits
          .filter((l) => l.enabled)
          .map((l) => ({
            type: l.type,
            scope: l.scope,
            nextResetAt: l.resetLocal ? new Date(l.resetLocal).toISOString() : null,
          })),
      };

      const url =
        mode === "edit" && agentId ? `/api/agents/${encodeURIComponent(agentId)}` : "/api/agents";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(err?.error?.message ?? "Failed to save agent");
      }
      const saved = (await res.json()) as Agent;
      toast.success(mode === "edit" ? "Agent updated" : "Agent added");
      setConfirmOpen(false);
      router.push(`/agents/${saved.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save agent");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <SkeletonCrossfade loading={loading} skeleton={<AgentWizardSkeleton />}>
        <div />
      </SkeletonCrossfade>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {mode === "edit" ? "Edit agent" : "Add agent"}
          </h1>
          <p className="text-sm text-muted-foreground">Step {step} of 3</p>
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((num) => (
            <span
              key={num}
              className={`inline-flex size-7 items-center justify-center rounded-full border text-xs font-medium ${
                step === num
                  ? "border-primary bg-primary text-primary-foreground"
                  : step > num
                    ? "border-ready/40 bg-ready/10 text-ready"
                    : "border-border text-muted-foreground"
              }`}
            >
              {step > num ? <Check className="size-3.5" /> : num}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-5 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
            className="space-y-5"
          >
            {step === 1 ? (
              <>
                <div className="space-y-2">
                  <Label>Preset</Label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {presets.map((preset) => {
                      const selected = presetKey === preset.key;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => handleSelectPreset(preset.key)}
                          className={`relative flex items-center gap-3 rounded-md border p-3 text-left transition-colors active:scale-[0.98] ${
                            selected ? "border-primary" : "border-border hover:bg-muted/50"
                          }`}
                        >
                          {selected ? (
                            <SlidingIndicator
                              layoutId="wizard-preset-pill"
                              className="bg-accent ring-1 ring-primary rounded-md"
                            />
                          ) : null}
                          <span className="relative z-10 flex items-center gap-3">
                            <AgentLogo
                              name={preset.label}
                              logoUrl={preset.logoUrl}
                              presetKey={preset.key}
                              size="sm"
                            />
                            <span className="text-sm font-medium">{preset.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedPreset ? (
                  <div className="space-y-2">
                    <Label>Plan</Label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {selectedPreset.plans.map((plan) => {
                        const selected = planKey === plan.key;
                        return (
                          <button
                            key={plan.key}
                            type="button"
                            onClick={() => handleSelectPlan(plan.key)}
                            className={`relative rounded-md border px-3 py-2 text-left text-sm transition-colors active:scale-[0.98] ${
                              selected
                                ? "border-primary font-medium"
                                : "border-border hover:bg-muted/50"
                            }`}
                          >
                            {selected ? (
                              <SlidingIndicator
                                layoutId="wizard-plan-pill"
                                className="bg-accent ring-1 ring-primary rounded-md"
                              />
                            ) : null}
                            <span className="relative z-10">{plan.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={!selectedPreset || !selectedPlan}
                    onClick={() => setStep(2)}
                  >
                    Next
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="agent-name">Agent name</Label>
                  <Input
                    id="agent-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Work Claude Code"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Logo</Label>
                  <div className="flex items-center gap-3">
                    <AgentLogo
                      name={name || "A"}
                      logoUrl={logoUrl}
                      presetKey={presetKey}
                      size="lg"
                    />
                    {cloudinaryEnabled ? (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={handleLogoUpload}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={uploading}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="size-3.5" />
                          {uploading ? "Uploading..." : "Upload logo"}
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Uses preset logo or letter tile.
                      </span>
                    )}
                    {logoUrl ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setLogoUrl(null)}
                      >
                        Use letter tile
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="purchase-date">Purchase date (reference only)</Label>
                  <DatePicker id="purchase-date" value={purchaseDate} onChange={setPurchaseDate} />
                </div>

                <div className="flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    <ArrowLeft className="size-4" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    disabled={!name.trim() || !purchaseDate}
                    onClick={() => setStep(3)}
                  >
                    Next
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="agent-timezone">Display timezone</Label>
                  <ComboboxSelect
                    id="agent-timezone"
                    value={timezone}
                    options={(() => {
                      try {
                        return Intl.supportedValuesOf("timeZone").map((tz) => ({
                          value: tz,
                          label: tz,
                        }));
                      } catch {
                        return [
                          { value: "UTC", label: "UTC" },
                          { value: "America/New_York", label: "America/New_York" },
                          { value: "Europe/London", label: "Europe/London" },
                          { value: "Asia/Tokyo", label: "Asia/Tokyo" },
                          { value: "Asia/Manila", label: "Asia/Manila" },
                        ];
                      }
                    })()}
                    placeholder="Select timezone..."
                    searchPlaceholder="Search timezone..."
                    onSelect={setTimezone}
                  />
                </div>

                <div className="space-y-3">
                  <Label>Reset times</Label>
                  <div className="divide-y divide-border rounded-md border border-border">
                    {limits.map((lim, idx) => (
                      <div key={`${lim.type}-${lim.scope}`} className="p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{lim.scope}</span>
                            <span className="rounded bg-secondary px-1.5 py-0.5 text-xs">
                              {formatLimitTypeLabel(lim.type)}
                            </span>
                          </div>
                          {lim.optional ? (
                            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={lim.enabled}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setLimits((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, enabled: checked } : item
                                    )
                                  );
                                }}
                              />
                              Track
                            </label>
                          ) : null}
                        </div>

                        {lim.enabled ? (
                          <div className="space-y-1">
                            <DateTimePicker
                              value={lim.resetLocal}
                              clearable
                              placeholder="Pick next reset date & time..."
                              onChange={(val) => {
                                setLimits((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, resetLocal: val } : item
                                  )
                                );
                              }}
                            />
                            <p className="text-xs text-muted-foreground">
                              {lim.type === "FIVE_HOUR"
                                ? "Leave empty if this window is currently ready."
                                : "Enter the next future reset date and time shown in the tool."}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>

                {validationError ? (
                  <p className="text-xs text-destructive">{validationError}</p>
                ) : null}

                <div className="flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>
                    <ArrowLeft className="size-4" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      if (validateStep3()) {
                        setConfirmOpen(true);
                      }
                    }}
                  >
                    {mode === "edit" ? "Save changes" : "Create agent"}
                  </Button>
                </div>
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={mode === "edit" ? "Save agent changes?" : "Create agent?"}
        description={
          mode === "edit"
            ? `Update ${name} with these limit settings?`
            : `Add ${name} to your tracked agents?`
        }
        confirmLabel={mode === "edit" ? "Yes, save changes" : "Yes, create agent"}
        cancelLabel="No"
        loading={submitting}
        onConfirm={handleConfirmSubmit}
        onOpenChange={setConfirmOpen}
      />
    </div>
  );
}
