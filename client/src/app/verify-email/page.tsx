"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token");
  const { setProgress, setStatus } = useAuthDial();
  const [state, setState] = useState<"loading" | "ok" | "error">(() =>
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(() =>
    token ? "Verifying your email address..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) {
      setProgress(0.25);
      setStatus("error");
      return;
    }

    let cancelled = false;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setState("error");
          setMessage(data.error || "This verification link is invalid or has expired.");
          setProgress(0.25);
          setStatus("error");
          return;
        }
        setState("ok");
        setMessage("Your email is verified. You can sign in now.");
        setProgress(1);
        setStatus("success");
      })
      .catch(() => {
        if (!cancelled) {
          setState("error");
          setMessage("Verification failed. Please try again.");
          setProgress(0.25);
          setStatus("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, setProgress, setStatus]);

  return (
    <div className="w-full space-y-5">
      {state === "loading" && (
        <>
          <div className="inline-flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <AnimatedIcon kind="loader" active className="size-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
              Verifying email
            </h1>
            <p className="text-[14px] text-muted-foreground">{message}</p>
          </div>
        </>
      )}

      {state === "ok" && (
        <>
          <div className="inline-flex size-10 items-center justify-center rounded-full bg-ready/15 text-ready">
            <AnimatedIcon kind="check-circle" active className="size-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
              Email verified
            </h1>
            <p className="text-[14px] text-muted-foreground">{message}</p>
          </div>
          <Link
            href="/sign-in"
            className="inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Continue to sign in
          </Link>
        </>
      )}

      {state === "error" && (
        <>
          <div className="inline-flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <AnimatedIcon kind="alert" active className="size-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
              Verification link expired
            </h1>
            <p className="text-[14px] text-muted-foreground">{message}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/sign-up"
              className="inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create a new account
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex h-10 items-center justify-center rounded-[12px] border border-border px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-secondary"
            >
              Sign in
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-52 w-full animate-pulse rounded-[16px] bg-muted/40" />}>
        <VerifyEmailInner />
      </Suspense>
    </AuthShell>
  );
}
