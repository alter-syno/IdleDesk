"use client";

import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as {
        message?: string;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setError(data?.error?.message ?? "Request failed");
      } else {
        setMessage(
          data?.message ??
            "If an account exists for that email, a password reset link has been sent."
        );
      }
    } catch {
      setError("Could not send request");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell showVisual={false}>
      <div className="w-full max-w-md rounded-[20px] border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h1 className="text-[22px] font-semibold tracking-tight">Reset password</h1>
          <p className="text-[13px] text-muted-foreground">
            Enter your account email and we will send a single-use reset link valid for 1 hour.
          </p>
        </div>

        {message ? (
          <div className="space-y-4 rounded-[12px] border border-border bg-secondary/40 p-4 text-center">
            <MailCheck className="mx-auto size-6 text-primary" />
            <p className="text-[14px] text-foreground">{message}</p>
            <Link href="/sign-in" className="inline-flex">
              <Button variant="outline" size="sm">
                <ArrowLeft className="size-3.5" />
                Back to sign in
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Email</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button type="submit" className="h-10 w-full" disabled={loading}>
              {loading ? "Sending..." : "Send reset link"}
            </Button>
            <div className="text-center">
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
