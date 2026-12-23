"use client";

import { AlertCircle, Check, Download, ExternalLink, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { ReauthDialog } from "@/Components/Dialogs/ReauthDialog";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { PageReveal } from "@/Components/Motion/MotionPrimitives";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { EmbedsSkeleton } from "@/Components/Ui/PageSkeletons";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import type { Agent, Widget } from "@/Types/Contract";

type EmbedTheme = "light" | "dark";
type EmbedSize = "compact" | "standard" | "wide";

const SIZE_DIMENSIONS: Record<EmbedSize, { width: number; height: number; label: string }> = {
  compact: { width: 280, height: 180, label: "Compact (280x180)" },
  standard: { width: 340, height: 240, label: "Standard (340x240)" },
  wide: { width: 460, height: 300, label: "Wide (460x300)" },
};

export function EmbedsView({
  appUrl,
  appName,
  hasPassword,
}: {
  appUrl: string;
  appName: string;
  hasPassword: boolean;
}) {
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [previewToken, setPreviewToken] = useState<string>("");
  const [theme, setTheme] = useState<EmbedTheme>("light");
  const [size, setSize] = useState<EmbedSize>("standard");
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);

  const [createReauthOpen, setCreateReauthOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<Widget | null>(null);
  const [revokeReauthOpen, setRevokeReauthOpen] = useState(false);
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);
  const [reauthPassword, setReauthPassword] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadError(null);
      try {
        const [widgetsRes, agentsRes] = await Promise.all([
          apiFetch("/api/widgets"),
          apiFetch("/api/agents"),
        ]);
        if (!widgetsRes.ok) {
          const err = (await widgetsRes.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(err?.error?.message ?? `Failed to load widgets (${widgetsRes.status})`);
        }
        if (active) {
          setWidgets((await widgetsRes.json()) as Widget[]);
          if (agentsRes.ok) {
            setAgents((await agentsRes.json()) as Agent[]);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load widget tokens");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateWidget(password?: string) {
    if (!label.trim()) return;
    setBusy(true);
    setCreateError(null);
    try {
      const res = await apiFetch("/api/widgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim(), password }),
      });
      const data = (await res.json().catch(() => null)) as
        Widget | { error?: { code?: string; message?: string } } | null;

      if (!res.ok) {
        const apiErr = (data as { error?: { code?: string; message?: string } } | null)?.error;
        if (res.status === 401 && apiErr?.code === "REAUTH_FAILED" && !password) {
          setCreateReauthOpen(true);
          return;
        }
        throw new Error(apiErr?.message ?? `Could not create widget token (${res.status})`);
      }

      const created = data as Widget;
      setWidgets((prev) => [created, ...prev]);
      if (created.token) {
        setCreatedToken(created.token);
        setPreviewToken(created.token);
      }
      setLabel("");
      toast.success("Widget token created");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create token";
      setCreateError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeConfirm(passwordOverride?: string) {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/widgets/${encodeURIComponent(revokeTarget.id)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordOverride ?? reauthPassword }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { code?: string; message?: string };
        } | null;
        if (res.status === 401 && err?.error?.code === "REAUTH_FAILED") {
          setRevokeConfirmOpen(false);
          setRevokeReauthOpen(true);
          return;
        }
        throw new Error(err?.error?.message ?? `Could not revoke token (${res.status})`);
      }
      setWidgets((prev) => prev.filter((item) => item.id !== revokeTarget.id));
      setRevokeTarget(null);
      setRevokeConfirmOpen(false);
      toast.success("Widget token revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke token");
    } finally {
      setBusy(false);
    }
  }

  function handleFormSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!label.trim() || busy) return;
    if (hasPassword) {
      setCreateReauthOpen(true);
    } else {
      handleCreateWidget();
    }
  }

  function toggleAgentFilter(agentId: string) {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  }

  const base = useMemo(() => {
    if (typeof window !== "undefined") {
      return window.location.origin;
    }
    return appUrl.replace(/\/+$/, "");
  }, [appUrl]);

  const activeToken = previewToken.trim() || createdToken || "YOUR_WIDGET_TOKEN";
  const hasRealToken = activeToken !== "YOUR_WIDGET_TOKEN";
  const dim = SIZE_DIMENSIONS[size];

  const embedPath = useMemo(() => {
    const params = new URLSearchParams();
    params.set("theme", theme);
    params.set("size", size);
    if (selectedAgentIds.length > 0) {
      params.set("agents", selectedAgentIds.join(","));
    }
    return `/embed/${encodeURIComponent(activeToken)}?${params.toString()}`;
  }, [activeToken, theme, size, selectedAgentIds]);

  const embedUrl = `${base}${embedPath}`;
  const jsonUrl = `${base}/api/widget/${encodeURIComponent(activeToken)}`;
  const iframeSnippet = `<iframe src="${embedUrl}" width="${dim.width}" height="${dim.height}" style="border:0;border-radius:12px;"></iframe>`;
  const scriptableCode = `const req = new Request("${jsonUrl}");
const data = await req.loadJSON();
const w = new ListWidget();
w.addText("${appName}").font = Font.boldSystemFont(13);
for (const item of data.items.slice(0, 3)) {
  const row = w.addText(item.agentName + " · " + item.status);
  row.font = Font.systemFont(11);
}
Script.setWidget(w);
Script.complete();`;

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyText(text: string, msg: string, key = "default") {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
    toast.success(msg);
  }

  function downloadTokenJson(tokenValue: string) {
    const slug = (label.trim() || "idledesk")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const payload = {
      label: label.trim() || "Widget token",
      prefix: tokenValue.slice(0, 8),
      token: tokenValue,
      embedUrl,
      apiUrl: jsonUrl,
      createdAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "idledesk"}-widget-token.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Downloaded token JSON");
  }

  return (
    <PageReveal
      loading={loading}
      skeleton={<EmbedsSkeleton />}
      className="mx-auto max-w-3xl space-y-6"
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Embeds & Widgets</h1>
        <p className="text-sm text-muted-foreground">
          Create read-only widget tokens for iframes, iOS Scriptable, Android, or PWA home screens.
        </p>
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="rounded-lg border border-border bg-card p-5 space-y-3"
      >
        <Label htmlFor="widget-label">Create widget token</Label>
        <div className="flex gap-2">
          <Input
            id="widget-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Notion dashboard"
            required
          />
          <Button type="submit" disabled={busy || !label.trim()}>
            <Plus className="size-4" />
            {busy ? "Creating..." : "Create"}
          </Button>
        </div>
        {createError ? <p className="text-xs text-destructive">{createError}</p> : null}
      </form>

      {createdToken ? (
        <div className="rounded-[20px] border border-primary bg-accent p-4 space-y-2.5">
          <div className="space-y-1">
            <p className="text-sm font-semibold">Save your widget token before closing</p>
            <p className="text-xs text-muted-foreground">
              This token is shown only once and will not be revealed again. Copy it or download the
              JSON backup now—it has also been loaded into the live preview below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded border border-border bg-background px-2.5 py-1.5 font-mono text-xs">
              {createdToken}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => copyText(createdToken, "Token copied", "token")}
            >
              <AnimatedIcon kind="copy" active={copiedKey === "token"} className="size-3.5" />
              {copiedKey === "token" ? "Copied" : "Copy"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => downloadTokenJson(createdToken)}
            >
              <Download className="size-3.5" />
              Download JSON
            </Button>
          </div>
        </div>
      ) : null}

      <div className="rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Active tokens</h2>
        </div>
        {loadError ? (
          <div className="flex items-center gap-2 p-4 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        ) : widgets.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            No widget tokens created yet. Create one above to generate an embeddable widget.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {widgets.map((widget) => (
              <div key={widget.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{widget.label}</p>
                    {widget.prefix ? (
                      <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {widget.prefix}••••
                      </code>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Created {new Date(widget.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => {
                    setRevokeTarget(widget);
                    if (hasPassword) {
                      setRevokeReauthOpen(true);
                    } else {
                      setRevokeConfirmOpen(true);
                    }
                  }}
                >
                  <AnimatedIcon kind="trash" className="size-3.5" />
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Add & configure widget</h2>
            <p className="text-xs text-muted-foreground">
              Pick theme, size, and timers, preview live, then copy the iframe code.
            </p>
          </div>
          {hasRealToken ? (
            <a
              href={embedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
            >
              Open standalone
              <ExternalLink className="size-3" />
            </a>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="embed-token-input">Widget token</Label>
            <Input
              id="embed-token-input"
              value={previewToken}
              onChange={(e) => setPreviewToken(e.target.value)}
              placeholder="Paste token or create one above"
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Theme</Label>
            <div className="flex gap-2">
              {(["light", "dark"] as const).map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={theme === opt ? "default" : "outline"}
                  onClick={() => setTheme(opt)}
                  className="capitalize"
                >
                  {opt}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Size</Label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SIZE_DIMENSIONS) as EmbedSize[]).map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={size === opt ? "default" : "outline"}
                  onClick={() => setSize(opt)}
                >
                  {SIZE_DIMENSIONS[opt].label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Timers to show</Label>
            {agents.length === 0 ? (
              <p className="text-xs text-muted-foreground">All timers (no agents added yet)</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant={selectedAgentIds.length === 0 ? "default" : "outline"}
                  onClick={() => setSelectedAgentIds([])}
                >
                  All ({agents.length})
                </Button>
                {agents.map((agent) => {
                  const active = selectedAgentIds.includes(agent.name);
                  return (
                    <Button
                      key={agent.id}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleAgentFilter(agent.name)}
                      className="gap-1"
                    >
                      {active ? <Check className="size-3" /> : null}
                      {agent.name}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Live preview</Label>
          <div className="flex justify-center overflow-x-auto rounded-lg border border-border bg-muted/40 p-4">
            {hasRealToken ? (
              <iframe
                title="Widget live preview"
                src={embedPath}
                width={dim.width}
                height={dim.height}
                className="rounded-xl border border-border bg-background"
              />
            ) : (
              <div
                style={{ width: dim.width, height: dim.height }}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background p-4 text-center"
              >
                <p className="text-xs font-medium">Create or paste a widget token</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  The live embed preview will render here.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-semibold">Iframe snippet</h3>
          <pre className="overflow-x-auto rounded border border-border bg-muted p-3 font-mono text-xs">
            {iframeSnippet}
          </pre>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => copyText(iframeSnippet, "Iframe snippet copied", "iframe")}
          >
            <AnimatedIcon kind="copy" active={copiedKey === "iframe"} className="size-3.5" />
            {copiedKey === "iframe" ? "Copied" : "Copy iframe"}
          </Button>
        </div>

        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-semibold">iOS Scriptable widget</h3>
          <pre className="overflow-x-auto rounded border border-border bg-muted p-3 font-mono text-xs">
            {scriptableCode}
          </pre>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => copyText(scriptableCode, "Scriptable code copied", "scriptable")}
          >
            <AnimatedIcon kind="copy" active={copiedKey === "scriptable"} className="size-3.5" />
            {copiedKey === "scriptable" ? "Copied" : "Copy script"}
          </Button>
        </div>

        <div className="space-y-1 pt-2">
          <h3 className="text-sm font-semibold">Android web widget & PWA</h3>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            <li>
              Open {embedUrl} in Chrome on Android (or install {appName} as a PWA).
            </li>
            <li>Tap the browser menu and choose &ldquo;Add to Home screen&rdquo;.</li>
            <li>Or use a Web Widget app pointing to {embedUrl} with a 60-second refresh.</li>
          </ol>
        </div>
      </div>

      <ReauthDialog
        open={createReauthOpen}
        hasPassword={hasPassword}
        title="Confirm identity to create widget"
        onVerified={handleCreateWidget}
        onOpenChange={setCreateReauthOpen}
      />

      <ReauthDialog
        open={revokeReauthOpen}
        hasPassword={hasPassword}
        title="Confirm identity to revoke widget"
        onVerified={(password) => {
          setReauthPassword(password);
          setRevokeConfirmOpen(true);
        }}
        onOpenChange={setRevokeReauthOpen}
      />

      <ConfirmDialog
        open={revokeConfirmOpen}
        title="Revoke widget token?"
        description={
          revokeTarget
            ? `Widgets using "${revokeTarget.label}" will stop updating immediately.`
            : ""
        }
        confirmLabel="Revoke"
        destructive
        loading={busy}
        onConfirm={() => handleRevokeConfirm()}
        onOpenChange={setRevokeConfirmOpen}
      />
    </PageReveal>
  );
}
