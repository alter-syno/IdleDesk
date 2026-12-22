"use client";

import { AnimatePresence, motion } from "motion/react";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { GoogleIcon } from "@/Components/Shell/GoogleIcon";
import { Button } from "@/Components/Ui/Button";
import { Label } from "@/Components/Ui/Label";

interface ReauthDialogProps {
  open: boolean;
  hasPassword: boolean;
  title?: string;
  description?: string;
  onVerified: (password?: string) => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
}

export function ReauthDialog({
  open,
  hasPassword,
  title = "Confirm your identity",
  description = "Re-authenticate before continuing with this sensitive action.",
  onVerified,
  onOpenChange,
}: ReauthDialogProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsGoogleRedirect, setNeedsGoogleRedirect] = useState(false);

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setPassword("");
      setError(null);
      setLoading(false);
      setNeedsGoogleRedirect(false);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hasPassword ? { password } : {}),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        if (!hasPassword) {
          setNeedsGoogleRedirect(true);
        }
        setError(data?.error?.message ?? "Authentication failed");
        setLoading(false);
        return;
      }
      await onVerified(hasPassword ? password : undefined);
      handleClose(false);
    } catch {
      setError("Could not verify your identity");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSessionConfirm() {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setNeedsGoogleRedirect(true);
        setError(
          data?.error?.message ??
            "Your Google session is older than 5 minutes. Sign in with Google again."
        );
        setLoading(false);
        return;
      }
      await onVerified(undefined);
      handleClose(false);
    } catch {
      setError("Could not verify your Google session");
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reauth-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              if (!loading) handleClose(false);
            }}
            className="fixed inset-0 bg-black/50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-lg"
          >
            <h2 id="reauth-dialog-title" className="text-base font-semibold">
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>

            {hasPassword ? (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reauth-password">Current password</Label>
                  <PasswordInput
                    id="reauth-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    autoFocus
                  />
                </div>
                {error ? <p className="text-xs text-destructive">{error}</p> : null}
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={() => handleClose(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading || !password}>
                    {loading ? "Verifying..." : "Continue"}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-muted-foreground">
                  {needsGoogleRedirect
                    ? "Sign in again with Google to refresh your session, then retry this action."
                    : "Confirm using your recent Google sign-in session."}
                </p>
                {error ? <p className="text-xs text-destructive">{error}</p> : null}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={() => handleClose(false)}
                  >
                    Cancel
                  </Button>
                  {needsGoogleRedirect ? (
                    <Button
                      type="button"
                      className="gap-2"
                      onClick={() => signIn("google", { callbackUrl: window.location.href })}
                    >
                      <GoogleIcon className="size-4" />
                      Continue with Google
                    </Button>
                  ) : (
                    <Button type="button" disabled={loading} onClick={handleGoogleSessionConfirm}>
                      {loading ? "Verifying..." : "Confirm"}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
