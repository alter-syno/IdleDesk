"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { ProfilePictureEditor } from "@/Components/Forms/ProfilePictureEditor";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { ActionButton, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import { GoogleIcon } from "@/Components/Shell/GoogleIcon";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { cn } from "@/Lib/Utils";

const USERNAME_RE = /^[a-z0-9_-]{3,30}$/;

const STEP_LABELS = ["Account", "Password", "Avatar"];

export function SignUpForm({
  googleEnabled,
  cloudinaryEnabled,
  allowSignup,
}: {
  googleEnabled: boolean;
  cloudinaryEnabled: boolean;
  allowSignup: boolean;
}) {
  const router = useRouter();
  const { setProgress, setStatus } = useAuthDial();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  const [emailError, setEmailError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [submitStatus, setSubmitStatus] = useState<ActionStatus>("idle");
  const [googleStatus, setGoogleStatus] = useState<ActionStatus>("idle");
  const [verificationSent, setVerificationSent] = useState(false);

  const hasLength = password.length >= 12;
  const withinMax = password.length <= 128;
  const normalizedUsername = username.trim().toLowerCase();
  const usernameFormatValid = USERNAME_RE.test(normalizedUsername);

  useEffect(() => {
    if (verificationSent) {
      setProgress(1);
      setStatus("success");
      return;
    }
    setProgress(step === 1 ? 0.33 : step === 2 ? 0.66 : 0.92);
    setStatus(error ? "error" : "idle");
  }, [step, verificationSent, error, setProgress, setStatus]);

  if (!allowSignup) {
    return (
      <div className="space-y-4">
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
          Sign-ups disabled
        </h1>
        <p className="text-[14px] text-muted-foreground">
          New registrations are turned off on this instance.
        </p>
        <Link
          href="/sign-in"
          className="inline-block text-[14px] font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  function handleNextStep1(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setEmailError(null);
    setUsernameError(null);
    setNameError(null);

    let invalid = false;
    if (!email.trim() || !email.includes("@")) {
      setEmailError("Enter a valid email address.");
      invalid = true;
    }
    if (!usernameFormatValid) {
      setUsernameError("Use 3–30 lowercase letters, numbers, _ or -.");
      invalid = true;
    }
    if (!name.trim()) {
      setNameError("Enter your display name.");
      invalid = true;
    }
    if (invalid) {
      setStatus("error");
      return;
    }
    setStep(2);
  }

  function handleNextStep2(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPasswordError(null);
    setConfirmError(null);

    let invalid = false;
    if (!hasLength || !withinMax) {
      setPasswordError("Password must be 12 to 128 characters.");
      invalid = true;
    }
    if (password !== confirmPassword) {
      setConfirmError("Passwords do not match.");
      invalid = true;
    }
    if (invalid) {
      setStatus("error");
      return;
    }
    setStep(3);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitStatus("loading");
    setStatus("idle");

    try {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          username: normalizedUsername,
          name: name.trim(),
          password,
          avatarUrl,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (
          response.status === 409 &&
          typeof data.error === "string" &&
          data.error.toLowerCase().includes("username")
        ) {
          setStep(1);
          setUsernameError(data.error);
        } else {
          setError(data.error || "Could not create account.");
        }
        setSubmitStatus("error");
        setStatus("error");
        return;
      }

      if (data.requiresVerification) {
        setSubmitStatus("success");
        setVerificationSent(true);
        return;
      }

      const signInRes = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (signInRes?.error) {
        setSubmitStatus("success");
        toast.success("Account created. Please sign in.");
        router.push("/sign-in");
        return;
      }

      setSubmitStatus("success");
      setStatus("success");
      setProgress(1);
      toast.success("Welcome to IdleDesk");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not create account. Please try again.");
      setSubmitStatus("error");
      setStatus("error");
    }
  }

  async function handleGoogleSignUp() {
    setError(null);
    setGoogleStatus("loading");
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setError("Could not start Google sign-up.");
      setGoogleStatus("error");
      setStatus("error");
    }
  }

  if (verificationSent) {
    return (
      <div className="space-y-4">
        <div className="inline-flex size-10 items-center justify-center rounded-full bg-ready/15 text-ready">
          <AnimatedIcon kind="check-circle" active className="size-5" />
        </div>
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
          Check your email
        </h1>
        <p className="text-[14px] text-muted-foreground">
          We sent a verification link to{" "}
          <span className="font-medium text-foreground">{email}</span>. Open the link to activate
          your account.
        </p>
        <Link
          href="/sign-in"
          className="inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h1 className="text-[28px] font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-[14px] text-muted-foreground">
          We store your profile and reset schedules only—never your AI provider keys or prompts.
        </p>
      </div>

      {googleEnabled && step === 1 && (
        <div className="space-y-4">
          <ActionButton
            type="button"
            variant="outline"
            fullWidth
            status={googleStatus}
            onClick={handleGoogleSignUp}
            className="h-10 w-full gap-2.5 rounded-[12px] text-[14px] font-medium"
          >
            <GoogleIcon className="size-4 shrink-0" />
            <span>Continue with Google</span>
          </ActionButton>
          <div className="relative flex items-center">
            <span className="h-px flex-1 bg-border" />
            <span className="px-3 text-[12px] text-muted-foreground">or create with email</span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
          <span>
            Step {step} of 3 — <span className="text-foreground">{STEP_LABELS[step - 1]}</span>
          </span>
          <span className="tabular-nums">{Math.round((step / 3) * 100)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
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

      {step === 1 && (
        <form onSubmit={handleNextStep1} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(null);
              }}
              aria-invalid={Boolean(emailError)}
              placeholder="alex@example.com"
            />
            {emailError && (
              <p className="text-[12px] text-destructive" role="alert">
                {emailError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="signup-username">Username</Label>
              {username.length > 0 && (
                <span
                  className={cn(
                    "text-[12px]",
                    usernameFormatValid ? "text-ready" : "text-muted-foreground"
                  )}
                >
                  {usernameFormatValid ? "Valid handle" : "3–30 lowercase, digits, _ or -"}
                </span>
              )}
            </div>
            <Input
              id="signup-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                setUsernameError(null);
              }}
              aria-invalid={Boolean(usernameError)}
              placeholder="alex_dev"
            />
            {usernameError && (
              <p className="text-[12px] text-destructive" role="alert">
                {usernameError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Display name</Label>
            <Input
              id="signup-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(null);
              }}
              aria-invalid={Boolean(nameError)}
              placeholder="Alex Rivera"
            />
            {nameError && (
              <p className="text-[12px] text-destructive" role="alert">
                {nameError}
              </p>
            )}
          </div>

          <Button type="submit" className="h-10 w-full gap-1.5 rounded-[12px] text-[14px]">
            Continue
            <AnimatedIcon kind="arrow-right" className="size-4" />
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleNextStep2} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <PasswordInput
              id="signup-password"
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
            <Label htmlFor="signup-confirm-password">Confirm password</Label>
            <PasswordInput
              id="signup-confirm-password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setConfirmError(null);
              }}
              aria-invalid={Boolean(confirmError)}
              placeholder="Repeat your password"
            />
            {confirmError && (
              <p className="text-[12px] text-destructive" role="alert">
                {confirmError}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(1)}
              className="h-10 gap-1.5 rounded-[12px]"
            >
              <AnimatedIcon kind="arrow-left" className="size-4" />
              Back
            </Button>
            <Button type="submit" className="h-10 flex-1 gap-1.5 rounded-[12px] text-[14px]">
              Continue
              <AnimatedIcon kind="arrow-right" className="size-4" />
            </Button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {cloudinaryEnabled ? (
            <ProfilePictureEditor
              name={name || username || "User"}
              value={avatarUrl}
              onChange={setAvatarUrl}
              cloudinaryEnabled={cloudinaryEnabled}
            />
          ) : (
            <AvatarPicker value={avatarUrl} onChange={setAvatarUrl} cloudinaryEnabled={false} />
          )}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(2)}
              className="h-10 gap-1.5 rounded-[12px]"
            >
              <AnimatedIcon kind="arrow-left" className="size-4" />
              Back
            </Button>
            <ActionButton
              type="submit"
              fullWidth
              status={submitStatus}
              className="h-10 flex-1 rounded-[12px] text-[14px]"
            >
              Create account
            </ActionButton>
          </div>
        </form>
      )}

      <p className="border-t border-border pt-4 text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
