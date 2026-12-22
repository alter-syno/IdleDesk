"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { Button } from "@/Components/Ui/Button";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "Verifying your email..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (res.ok) {
          setStatus("ok");
          setMessage("Your email has been verified. You can sign in now.");
        } else {
          const data = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setStatus("error");
          setMessage(data?.error?.message ?? "Verification link is invalid or expired.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Could not verify email.");
      });
  }, [token]);

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="text-center">
        <Link href="/" className="inline-flex justify-center">
          <BrandMark />
        </Link>
      </div>
      <div className="rounded-lg border border-border bg-card p-6 text-center space-y-4">
        <h1 className="text-lg font-semibold">Email verification</h1>
        <p
          className={`text-sm ${status === "error" ? "text-destructive" : "text-muted-foreground"}`}
        >
          {message}
        </p>
        {status !== "loading" ? (
          <Link href="/sign-in" className="inline-flex">
            <Button>Go to sign in</Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Suspense
        fallback={<div className="h-40 w-full max-w-sm animate-pulse rounded-lg bg-muted/40" />}
      >
        <VerifyEmailInner />
      </Suspense>
    </div>
  );
}
