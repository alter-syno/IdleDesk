"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { ActionButton, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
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
  const { setProgress, setStatus } = useAuthDial();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    urlError ? (ERROR_MESSAGES[urlError] ?? "Sign-in failed.") : null
  );
  const [submitStatus, setSubmitStatus] = useState<ActionStatus>("idle");
  const [googleStatus, setGoogleStatus] = useState<ActionStatus>("idle");
  const [showEmailForm, setShowEmailForm] = useState(!googleEnabled);

  useEffect(() => {
    setProgress(showEmailForm ? 0.6 : 0.4);
    setStatus(error ? "error" : "idle");
  }, [showEmailForm, error, setProgress, setStatus]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setEmailError(null);
    setPasswordError(null);

    let invalid = false;
    if (!email.trim() || !email.includes("@")) {
      setEmailError("Enter a valid email address.");
      invalid = true;
    }
    if (!password) {
      setPasswordError("Enter your password.");
      invalid = true;
    }
    if (invalid) {
      setStatus("error");
      return;
    }

    setSubmitStatus("loading");
    setStatus("idle");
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
        setSubmitStatus("error");
        setStatus("error");
        return;
      }
      setSubmitStatus("success");
      setStatus("success");
      setProgress(1);
      toast.success("Signed in");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
      setSubmitStatus("error");
      setStatus("error");
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleStatus("loading");
    setStatus("idle");
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setError("Could not start Google sign-in. Please try again.");
      setGoogleStatus("error");
      setStatus("error");
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">Sign in</h1>
        <p className="text-[14px] text-muted-foreground">
          Track your reset windows without storing any AI provider keys or prompts.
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

      {googleEnabled && (
        <ActionButton
          type="button"
          variant="outline"
          fullWidth
          status={googleStatus}
          onClick={handleGoogleSignIn}
          disabled={submitStatus === "loading"}
          className="h-10 w-full gap-2.5 rounded-[12px] text-[14px] font-medium"
        >
          <GoogleIcon className="size-4 shrink-0" />
          <span>Continue with Google</span>
        </ActionButton>
      )}

      {!showEmailForm ? (
        <div className="space-y-3">
          <div className="relative flex items-center py-1">
            <span className="h-px flex-1 bg-border" />
            <span className="px-3 text-[12px] text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowEmailForm(true)}
            className="h-10 w-full rounded-[12px] border border-border text-[13px] font-medium"
          >
            Sign in with email and password
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {googleEnabled && (
            <div className="relative flex items-center">
              <span className="h-px flex-1 bg-border" />
              <span className="px-3 text-[12px] text-muted-foreground">or with email</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="signin-email">Email</Label>
            <Input
              id="signin-email"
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="signin-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-[12px] font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="signin-password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(null);
                setError(null);
              }}
              aria-invalid={Boolean(passwordError)}
              placeholder="Enter your password"
            />
            {passwordError && (
              <p className="text-[12px] text-destructive" role="alert">
                {passwordError}
              </p>
            )}
          </div>

          <ActionButton
            type="submit"
            fullWidth
            status={submitStatus}
            disabled={googleStatus === "loading"}
            className="h-10 w-full gap-1.5 rounded-[12px] text-[14px]"
          >
            <span>Sign in</span>
            <AnimatedIcon kind="arrow-right" className="size-4" />
          </ActionButton>
        </form>
      )}

      <div className="space-y-2 border-t border-border pt-4 text-[13px] text-muted-foreground">
        <p>Passwords are hashed with Argon2id and auth endpoints are rate-limited.</p>
        {allowSignup && (
          <p>
            New to IdleDesk?{" "}
            <Link
              href="/sign-up"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
