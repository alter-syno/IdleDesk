"use client";

import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { Button } from "@/Components/Ui/Button";
import { Label } from "@/Components/Ui/Label";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not reset password");
      } else {
        setDone(true);
      }
    } catch {
      setError("Could not reset password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-[20px] border border-border bg-card p-6 sm:p-7 space-y-5">
      <div className="space-y-1">
        <h1 className="text-[22px] font-semibold tracking-tight">Choose a new password</h1>
        <p className="text-[13px] text-muted-foreground">
          Use at least 12 characters. Updating your password signs out existing sessions.
        </p>
      </div>

      {done ? (
        <div className="space-y-4 rounded-[12px] border border-border bg-secondary/40 p-4 text-center">
          <CheckCircle2 className="mx-auto size-6 text-ready" />
          <p className="text-[14px] text-foreground">Your password has been updated.</p>
          <Link href="/sign-in" className="inline-flex">
            <Button size="sm">Sign in</Button>
          </Link>
        </div>
      ) : !token ? (
        <div className="space-y-3">
          <p className="text-[14px] text-destructive">Missing or invalid reset token.</p>
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Request a new reset link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="reset-password">New password</Label>
              <span
                className={`inline-flex items-center gap-1 text-[11px] ${
                  password.length >= 12 ? "text-ready" : "text-muted-foreground"
                }`}
              >
                <Lock className="size-3" />
                {password.length}/12+ chars
              </span>
            </div>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              placeholder="At least 12 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={12}
              required
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <Button type="submit" className="h-10 w-full" disabled={loading}>
            {loading ? "Updating..." : "Update password"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell showVisual={false}>
      <Suspense
        fallback={<div className="h-56 w-full max-w-md animate-pulse rounded-[20px] bg-muted/40" />}
      >
        <ResetPasswordInner />
      </Suspense>
    </AuthShell>
  );
}
