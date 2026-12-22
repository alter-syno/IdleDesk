"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { BrandMark } from "@/Components/Shell/BrandMark";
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
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <Link href="/" className="inline-flex justify-center">
          <BrandMark />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">Choose a new password</h1>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        {done ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-foreground">Your password has been updated.</p>
            <Link href="/sign-in" className="inline-flex">
              <Button>Sign in</Button>
            </Link>
          </div>
        ) : !token ? (
          <p className="text-sm text-destructive">Missing reset token.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reset-password">New password (12+ characters)</Label>
              <PasswordInput
                id="reset-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={12}
                required
              />
            </div>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Updating..." : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Suspense
        fallback={<div className="h-48 w-full max-w-sm animate-pulse rounded-lg bg-muted/40" />}
      >
        <ResetPasswordInner />
      </Suspense>
    </div>
  );
}
