"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { Button } from "@/Components/Ui/Button";

function UnsubscribeInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUnsubscribe() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(data?.error?.message ?? "Could not unsubscribe");
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unsubscribe");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="text-center">
        <Link href="/" className="inline-flex justify-center">
          <BrandMark />
        </Link>
      </div>
      <div className="rounded-lg border border-border bg-card p-6 text-center space-y-4">
        <h1 className="text-lg font-semibold">Email alerts</h1>
        {done ? (
          <>
            <p className="text-sm text-muted-foreground">
              You have been unsubscribed from email alerts. You can re-enable them anytime in
              Settings.
            </p>
            <Link href="/settings" className="inline-flex">
              <Button variant="outline">Open settings</Button>
            </Link>
          </>
        ) : !token ? (
          <p className="text-sm text-destructive">Missing unsubscribe token.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Confirm below to stop receiving email notifications for agent limit resets.
            </p>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button type="button" onClick={handleUnsubscribe} disabled={loading}>
              {loading ? "Updating..." : "Unsubscribe from email alerts"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Suspense
        fallback={<div className="h-40 w-full max-w-sm animate-pulse rounded-lg bg-muted/40" />}
      >
        <UnsubscribeInner />
      </Suspense>
    </div>
  );
}
