"use client";

import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { GoogleIcon } from "@/Components/Shell/GoogleIcon";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";

const ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: "Invalid email or password.",
  EMAIL_NOT_VERIFIED: "Please verify your email address before signing in.",
  LinkPasswordRequired:
    "An account with this email already exists. Sign in with your password first.",
  SignupDisabled: "New sign-ups are currently disabled.",
  EmailNotVerified: "Your Google email is not verified.",
};

export function SignInForm({
  googleEnabled,
  allowSignup,
}: {
  googleEnabled: boolean;
  allowSignup: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    urlError ? (ERROR_MESSAGES[urlError] ?? "Sign-in failed.") : null
  );
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(!googleEnabled);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (result?.error) {
        if (result.status === 429) {
          setError("Too many sign-in attempts. Please wait 15 minutes.");
        } else {
          setError(ERROR_MESSAGES[result.code ?? result.error] ?? "Invalid email or password.");
        }
        setLoading(false);
        return;
      }
      toast.success("Signed in");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setError("Could not start Google sign-in. Please try again.");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="rounded-[20px] border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h1 className="text-[22px] font-semibold tracking-tight">Sign in</h1>
          <p className="text-[13px] text-muted-foreground">
            Open your reset rail, countdown alerts, and embeddable widgets.
          </p>
        </div>

        {googleEnabled ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full gap-2.5 font-medium"
            disabled={googleLoading || loading}
            onClick={handleGoogleSignIn}
          >
            {googleLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <GoogleIcon className="size-4" />
            )}
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </Button>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 px-3 py-2 text-[13px] text-destructive"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {!showEmailForm ? (
          <button
            type="button"
            onClick={() => setShowEmailForm(true)}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border border-border bg-secondary/50 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Sign in with email and password instead
            <ArrowRight className="size-3.5" />
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 border-t border-border pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="signin-email">Email</Label>
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="signin-password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-[13px] text-muted-foreground hover:text-foreground hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="signin-password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="h-10 w-full" disabled={loading || googleLoading}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : null}
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        )}

        <div className="flex items-center justify-between border-t border-border pt-3 text-[12px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-primary" />
            Rate-limited &amp; Argon2id secured
          </span>
          {allowSignup ? (
            <Link href="/sign-up" className="font-medium text-foreground hover:underline">
              Create account
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
