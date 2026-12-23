"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { ActionButton, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import { Label } from "@/Components/Ui/Label";
import { cn } from "@/Lib/Utils";

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const { setProgress, setStatus } = useAuthDial();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<ActionStatus>("idle");
  const [done, setDone] = useState(false);

  const hasLength = password.length >= 12;
  const withinMax = password.length <= 128;

  useEffect(() => {
    if (!token || expired) {
      setProgress(0.25);
      setStatus("error");
      return;
    }
    setProgress(done ? 1 : 0.65);
    setStatus(done ? "success" : error ? "error" : "idle");
  }, [token, expired, done, error, setProgress, setStatus]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPasswordError(null);
    setConfirmError(null);

    let invalid = false;
    if (!hasLength || !withinMax) {
      setPasswordError("Password must be 12 to 128 characters.");
      invalid = true;
    }
    if (password !== confirm) {
      setConfirmError("Passwords do not match.");
      invalid = true;
    }
    if (invalid) {
      setStatus("error");
      return;
    }

    setSubmitStatus("loading");
    setStatus("idle");
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = data.error || "Invalid or expired reset link.";
        if (response.status === 400 || response.status === 410) {
          setExpired(true);
        }
        setError(msg);
        setSubmitStatus("error");
        setStatus("error");
        return;
      }
      setSubmitStatus("success");
      setDone(true);
      toast.success("Password updated");
      setTimeout(() => router.push("/sign-in"), 1200);
    } catch {
      setError("Could not reset password. Please try again.");
      setSubmitStatus("error");
      setStatus("error");
    }
  }

  if (!token || expired) {
    return (
      <div className="w-full space-y-5">
        <div className="inline-flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <AnimatedIcon kind="alert" active className="size-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
            Reset link expired
          </h1>
          <p className="text-[14px] text-muted-foreground">
            {error || "This password reset link is invalid or has already been used."}
          </p>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="w-full space-y-5">
        <div className="inline-flex size-10 items-center justify-center rounded-full bg-ready/15 text-ready">
          <AnimatedIcon kind="check-circle" active className="size-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
            Password updated
          </h1>
          <p className="text-[14px] text-muted-foreground">
            Redirecting you to sign in with your new password.
          </p>
        </div>
        <Link
          href="/sign-in"
          className="inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
          Choose a new password
        </h1>
        <p className="text-[14px] text-muted-foreground">
          Your new password is hashed with Argon2id before it is stored.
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
          <Label htmlFor="reset-password">New password</Label>
          <PasswordInput
            id="reset-password"
            required
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setPasswordError(null);
            }}
            aria-invalid={Boolean(passwordError)}
            placeholder="At least 12 characters"
          />
          <ul className="space-y-1 pt-1 text-[12px]">
            <li
              className={cn(
                "flex items-center gap-1.5",
                hasLength ? "text-ready" : "text-muted-foreground"
              )}
            >
              <AnimatedIcon kind="check" active={hasLength} className="size-3.5" />
              At least 12 characters
            </li>
            <li
              className={cn(
                "flex items-center gap-1.5",
                password.length > 0 && withinMax ? "text-ready" : "text-muted-foreground"
              )}
            >
              <AnimatedIcon
                kind="check"
                active={password.length > 0 && withinMax}
                className="size-3.5"
              />
              Up to 128 characters
            </li>
          </ul>
          {passwordError && (
            <p className="text-[12px] text-destructive" role="alert">
              {passwordError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm">Confirm password</Label>
          <PasswordInput
            id="reset-confirm"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value);
              setConfirmError(null);
            }}
            aria-invalid={Boolean(confirmError)}
            placeholder="Repeat your new password"
          />
          {confirmError && (
            <p className="text-[12px] text-destructive" role="alert">
              {confirmError}
            </p>
          )}
        </div>

        <ActionButton
          type="submit"
          fullWidth
          status={submitStatus}
          className="h-10 w-full rounded-[12px] text-[14px]"
        >
          Update password
        </ActionButton>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-64 w-full animate-pulse rounded-[16px] bg-muted/40" />}>
        <ResetPasswordInner />
      </Suspense>
    </AuthShell>
  );
}
