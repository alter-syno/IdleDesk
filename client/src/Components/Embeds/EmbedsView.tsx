"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { ReauthDialog } from "@/Components/Dialogs/ReauthDialog";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import type { Widget } from "@/Types/Contract";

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
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("");
  const [createdToken, setCreatedToken] = useState<string | null>(null);

  const [createReauthOpen, setCreateReauthOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<Widget | null>(null);
  const [revokeReauthOpen, setRevokeReauthOpen] = useState(false);
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);
  const [reauthPassword, setReauthPassword] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await apiFetch("/api/widgets");
        if (res.ok && active) {
          setWidgets((await res.json()) as Widget[]);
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
    try {
      const res = await apiFetch("/api/widgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim(), password }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(err?.error?.message ?? "Could not create widget token");
      }
      const created = (await res.json()) as Widget;
      setWidgets((prev) => [created, ...prev]);
      setCreatedToken(created.token ?? null);
      setLabel("");
      toast.success("Widget token created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create token");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeConfirm() {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/widgets/${encodeURIComponent(revokeTarget.id)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: reauthPassword }),
      });
      if (!res.ok) throw new Error("Could not revoke token");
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

  const base = appUrl.replace(/\/+$/, "");
  const sampleToken = createdToken ?? "YOUR_WIDGET_TOKEN";
  const embedUrl = `${base}/embed/${sampleToken}`;
  const jsonUrl = `${base}/api/widget/${sampleToken}`;
  const iframeSnippet = `<iframe src="${embedUrl}" width="320" height="220" style="border:0;border-radius:8px;"></iframe>`;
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

  function copyText(text: string, msg: string) {
    navigator.clipboard.writeText(text);
    toast.success(msg);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Embeds & Widgets</h1>
        <p className="text-sm text-muted-foreground">
          Create read-only widget tokens for iframes, iOS Scriptable, Android, or PWA home screens.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          setCreateReauthOpen(true);
        }}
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
            Create
          </Button>
        </div>
      </form>

      {createdToken ? (
        <div className="rounded-lg border border-[#5BB8FF] bg-accent/40 p-4 space-y-2">
          <p className="text-sm font-medium">Copy your new widget token now</p>
          <p className="text-xs text-muted-foreground">
            For security, this token is only shown once.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded border border-border bg-background px-2.5 py-1.5 font-mono text-xs">
              {createdToken}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => copyText(createdToken, "Token copied")}
            >
              <Copy className="size-3.5" />
              Copy
            </Button>
          </div>
        </div>
      ) : null}

      <div className="rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Active tokens</h2>
        </div>
        {loading ? (
          <div className="p-4 text-sm text-muted-foreground">Loading...</div>
        ) : widgets.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">No widget tokens created yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {widgets.map((widget) => (
              <div key={widget.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{widget.label}</p>
                  <p className="text-xs text-muted-foreground">
                    Created {new Date(widget.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setRevokeTarget(widget);
                    setRevokeReauthOpen(true);
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">Iframe snippet</h2>
        <pre className="overflow-x-auto rounded border border-border bg-muted p-3 font-mono text-xs">
          {iframeSnippet}
        </pre>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => copyText(iframeSnippet, "Iframe snippet copied")}
        >
          <Copy className="size-3.5" />
          Copy iframe
        </Button>

        <h2 className="pt-2 text-sm font-semibold">iOS Scriptable widget</h2>
        <pre className="overflow-x-auto rounded border border-border bg-muted p-3 font-mono text-xs">
          {scriptableCode}
        </pre>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => copyText(scriptableCode, "Scriptable code copied")}
        >
          <Copy className="size-3.5" />
          Copy script
        </Button>

        <h2 className="pt-2 text-sm font-semibold">Android web widget & PWA</h2>
        <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
          <li>
            Open {embedUrl} in Chrome on Android (or install {appName} as a PWA).
          </li>
          <li>Tap the browser menu and choose &ldquo;Add to Home screen&rdquo;.</li>
          <li>Or use a Web Widget app pointing to {embedUrl} with a 60-second refresh.</li>
        </ol>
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
        onConfirm={handleRevokeConfirm}
        onOpenChange={setRevokeConfirmOpen}
      />
    </div>
  );
}
