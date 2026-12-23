"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { ActionButton, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";

const RESEND_COOLDOWN_SEC = 60;

function ForgotPasswordContent() {
  const { setProgress, setStatus } = useAuthDial();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<ActionStatus>("idle");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    setProgress(sent ? 1 : 0.45);
    setStatus(sent ? "success" : error ? "error" : "idle");
  }, [sent, error, setProgress, setStatus]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function sendReset(targetEmail: string) {
    setError(null);
    setSubmitStatus("loading");
    setStatus("idle");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error || "Could not send reset email.");
        setSubmitStatus("error");
        setStatus("error");
        return;
      }
      setSubmitStatus("success");
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch {
      setError("Network error. Please try again.");
      setSubmitStatus("error");
      setStatus("error");
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setEmailError(null);
    if (!email.trim() || !email.includes("@")) {
      setEmailError("Enter a valid email address.");
      setStatus("error");
      return;
    }
    await sendReset(email.trim());
  }

  if (sent) {
    return (
      <div className="w-full space-y-5">
        <div className="inline-flex size-10 items-center justify-center rounded-full bg-ready/15 text-ready">
          <AnimatedIcon kind="check-circle" active className="size-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
            Check your email
          </h1>
          <p className="text-[14px] text-muted-foreground">
            If an account exists for <span className="font-medium text-foreground">{email}</span>,
            we sent a reset link that expires in 1 hour.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
          >
            <AnimatedIcon kind="alert" className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            type="button"
            variant="outline"
            status={submitStatus === "loading" ? "loading" : "idle"}
            disabled={cooldown > 0}
            onClick={() => sendReset(email.trim())}
            className="h-10 gap-1.5 rounded-[12px] text-[13px]"
          >
            <AnimatedIcon kind="rotate-ccw" className="size-3.5" />
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend link"}
          </ActionButton>
          <Link
            href="/sign-in"
            className="text-[13px] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
          Reset your password
        </h1>
        <p className="text-[14px] text-muted-foreground">
          Enter your account email and we will send a single-use reset link.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
        >
          <AnimatedIcon kind="alert" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">Email</Label>
          <Input
            id="forgot-email"
            type="email"
            required
            autoFocus
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError(null);
              setError(null);
            }}
            aria-invalid={Boolean(emailError)}
            placeholder="you@example.com"
          />
          {emailError && (
            <p className="text-[12px] text-destructive" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <ActionButton
          type="submit"
          fullWidth
          status={submitStatus}
          className="h-10 w-full gap-1.5 rounded-[12px] text-[14px]"
        >
          <span>Send reset link</span>
          <AnimatedIcon kind="arrow-right" className="size-4" />
        </ActionButton>
      </form>

      <p className="border-t border-border pt-4 text-[13px] text-muted-foreground">
        Remembered your password?{" "}
        <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordContent />
    </AuthShell>
  );
}
