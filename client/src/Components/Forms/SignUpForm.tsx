"use client";

import { ArrowLeft, ArrowRight, Check, Info, Lock } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { SlidingIndicator } from "@/Components/Motion/MotionPrimitives";
import { GoogleIcon } from "@/Components/Shell/GoogleIcon";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { AVATAR_PATHS } from "@/Lib/Auth/Avatars";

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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState<string>(AVATAR_PATHS[0]);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!allowSignup) {
    return (
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">Sign-up disabled</h1>
        <p className="text-sm text-muted-foreground">
          New account registration is currently disabled on this instance.
        </p>
        <Link href="/sign-in" className="inline-flex">
          <Button variant="outline">Back to sign in</Button>
        </Link>
      </div>
    );
  }

  function handleNextStep1() {
    setError(null);
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!/^[a-z0-9_-]{3,30}$/.test(username.trim().toLowerCase())) {
      setError("Username must be 3-30 characters (a-z, 0-9, _, -).");
      return;
    }
    setUsername(username.trim().toLowerCase());
    setStep(2);
  }

  function handleNextStep2() {
    setError(null);
    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }
    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }
    setStep(3);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!image) {
      setError("Please choose a profile picture.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim(),
          password,
          image,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        requiresVerification?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setError(data?.error?.message ?? "Could not create account.");
        setLoading(false);
        return;
      }

      if (data?.requiresVerification) {
        setDoneMessage(
          "Account created. Check your email to verify your address before signing in."
        );
        setLoading(false);
        return;
      }

      toast.success("Account created");
      const signInRes = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (signInRes?.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        router.push("/sign-in");
      }
    } catch {
      setError("Could not create account.");
    } finally {
      setLoading(false);
    }
  }

  if (doneMessage) {
    return (
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">Check your email</h1>
        <p className="text-sm text-muted-foreground">{doneMessage}</p>
        <Link href="/sign-in" className="inline-flex">
          <Button>Go to sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="rounded-[20px] border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h1 className="text-[22px] font-semibold tracking-tight">Create account</h1>
          <p className="text-[13px] text-muted-foreground">
            Track cooldowns, configure alert lead times, and share read-only widgets.
          </p>
        </div>

        {googleEnabled ? (
          <>
            <Tooltip content="Creates your account automatically and opens a quick profile setup.">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full gap-2.5 font-medium"
                onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
              >
                <GoogleIcon className="size-4" />
                Continue with Google
              </Button>
            </Tooltip>
            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 text-[12px] text-muted-foreground">or with email</span>
              <div className="flex-grow border-t border-border" />
            </div>
          </>
        ) : null}

        <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-border bg-secondary p-1">
          {(
            [
              { id: 1, label: "1. Account" },
              { id: 2, label: "2. Security" },
              { id: 3, label: "3. Avatar" },
            ] as const
          ).map((item) => {
            const active = step === item.id;
            const canJump = item.id < step;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!canJump && !active}
                onClick={() => {
                  if (canJump) {
                    setError(null);
                    setStep(item.id);
                  }
                }}
                className={`relative rounded-[9px] px-2 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? "text-primary-foreground"
                    : canJump
                      ? "text-foreground hover:bg-background/50"
                      : "text-muted-foreground"
                }`}
              >
                {active ? (
                  <SlidingIndicator
                    layoutId="signup-step-pill"
                    className="rounded-[9px] bg-primary"
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="signup-email">Email</Label>
                  <Tooltip content="Used for sign-in, password reset, and agent reset email alerts.">
                    <Info className="size-3 text-muted-foreground" />
                  </Tooltip>
                </div>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="signup-username">Username</Label>
                  <Tooltip content="3-30 lowercase characters (a-z, 0-9, _, -).">
                    <Info className="size-3 text-muted-foreground" />
                  </Tooltip>
                </div>
                <Input
                  id="signup-username"
                  placeholder="your_handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  required
                />
              </div>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}

              <Button type="button" className="h-10 w-full" onClick={handleNextStep1}>
                Continue
                <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full name</Label>
                <Input
                  id="signup-name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="signup-password">Password</Label>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] ${
                      password.length >= 12 ? "text-ready" : "text-muted-foreground"
                    }`}
                  >
                    <Lock className="size-3" />
                    {password.length}/12+ chars
                  </span>
                </div>
                <PasswordInput
                  id="signup-password"
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={12}
                  required
                />
                <div className="h-1 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full transition-all duration-200 ${
                      password.length >= 12 ? "bg-ready" : "bg-primary"
                    }`}
                    style={{ width: `${Math.min(100, (password.length / 12) * 100)}%` }}
                  />
                </div>
              </div>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                >
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
                <Button type="button" className="flex-1" onClick={handleNextStep2}>
                  Continue
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label>Choose a profile picture</Label>
                <AvatarPicker
                  value={image}
                  onChange={setImage}
                  cloudinaryEnabled={cloudinaryEnabled}
                />
              </div>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setError(null);
                    setStep(2);
                  }}
                >
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  <Check className="size-4" />
                  {loading ? "Creating..." : "Create account"}
                </Button>
              </div>
            </motion.div>
          ) : null}
        </form>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-foreground underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
