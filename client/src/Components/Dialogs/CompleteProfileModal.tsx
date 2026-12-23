"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { ProfilePictureEditor } from "@/Components/Forms/ProfilePictureEditor";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { ActionButton, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { useAuthDial } from "@/Components/Shell/AuthDialContext";
import { AuthLayout } from "@/Components/Shell/AuthShell";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { AVATAR_PATHS } from "@/Lib/Auth/Avatars";
import { cn } from "@/Lib/Utils";

interface CompleteProfileModalProps {
  user: {
    name: string;
    username: string;
    email: string;
    image: string;
  };
  cloudinaryEnabled: boolean;
}

const USERNAME_RE = /^[a-z0-9_-]{3,30}$/;

export function CompleteProfileModal({ user, cloudinaryEnabled }: CompleteProfileModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-profile-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-background"
    >
      <AuthLayout hideHeaderLinks>
        <CompleteProfileContent user={user} cloudinaryEnabled={cloudinaryEnabled} />
      </AuthLayout>
    </div>
  );
}

function CompleteProfileContent({ user, cloudinaryEnabled }: CompleteProfileModalProps) {
  const router = useRouter();
  const { update } = useSession();
  const { setProgress, setStatus } = useAuthDial();
  const hasGooglePhoto = user.image.startsWith("https://lh3.googleusercontent.com/");

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(user.name || "");
  const [username, setUsername] = useState(user.username || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [image, setImage] = useState(user.image || AVATAR_PATHS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<ActionStatus>("idle");

  const normalizedUsername = username.trim().toLowerCase();
  const usernameFormatValid = USERNAME_RE.test(normalizedUsername);
  const hasLength = password.length >= 12;
  const withinMax = password.length <= 128;

  useEffect(() => {
    setProgress(step === 1 ? 0.33 : step === 2 ? 0.66 : 0.92);
    setStatus(error ? "error" : "idle");
  }, [step, error, setProgress, setStatus]);

  function handleNextFromStep1(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Display name is required.");
      return;
    }
    if (!usernameFormatValid) {
      setError("Username must be 3–30 lowercase characters (a-z, 0-9, _, -).");
      return;
    }
    setUsername(normalizedUsername);
    setStep(2);
  }

  function handleNextFromStep2(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!hasLength || !withinMax) {
      setError("Password must be 12 to 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setStep(3);
  }

  async function handleFinish(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!image) {
      setError("Please select or keep a profile picture.");
      return;
    }
    setSubmitStatus("loading");
    try {
      const res = await fetch("/api/account/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: normalizedUsername,
          password,
          image,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setError(data?.error?.message ?? "Could not save profile.");
        setSubmitStatus("error");
        return;
      }

      setSubmitStatus("success");
      setStatus("success");
      setProgress(1);
      await update();
      toast.success("Profile completed");
      router.refresh();
    } catch {
      setError("Could not save profile. Please try again.");
      setSubmitStatus("error");
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[12px] font-medium text-muted-foreground">
            <AnimatedIcon kind="sparkles" className="size-3 text-primary" />
            Step {step} of 3
          </span>
          <Tooltip content="All fields are required so you can sign in with either Google or your password and receive personalized alerts.">
            <span className="inline-flex cursor-help items-center gap-1 text-xs text-muted-foreground">
              <AnimatedIcon kind="info" className="size-3.5" />
              Why is this required?
            </span>
          </Tooltip>
        </div>
        <h2 id="complete-profile-title" className="text-[28px] font-semibold tracking-tight">
          Complete your profile
        </h2>
        <p className="text-[14px] text-muted-foreground">
          Finish setting up <span className="font-medium text-foreground">{user.email}</span> to
          unlock your workspace.
        </p>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {step === 1 && (
        <form onSubmit={handleNextFromStep1} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="cp-name">Display name</Label>
              <Tooltip content="Shown in the sidebar and in your email alert greetings.">
                <AnimatedIcon kind="info" className="size-3 text-muted-foreground" />
              </Tooltip>
            </div>
            <Input
              id="cp-name"
              autoFocus
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="Alex Rivera"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="cp-username">Username</Label>
                <Tooltip content="3–30 lowercase letters, numbers, underscores, or hyphens.">
                  <AnimatedIcon kind="info" className="size-3 text-muted-foreground" />
                </Tooltip>
              </div>
              {username.length > 0 && (
                <span
                  className={cn(
                    "text-[11px]",
                    usernameFormatValid ? "text-ready" : "text-muted-foreground"
                  )}
                >
                  {usernameFormatValid ? "Valid handle" : "3–30 lowercase, digits, _ or -"}
                </span>
              )}
            </div>
            <Input
              id="cp-username"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                setError(null);
              }}
              placeholder="alex_dev"
              required
            />
          </div>

          {error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="h-10 w-full rounded-[12px]">
            Continue
            <AnimatedIcon kind="arrow-right" className="size-4" />
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleNextFromStep2} noValidate className="space-y-4">
          <div className="flex items-start gap-2 rounded-[10px] border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
            <AnimatedIcon kind="lock" className="mt-0.5 size-3.5 shrink-0 text-foreground" />
            <span>
              Set a password (12+ characters) for sensitive actions like deleting your account or
              managing embed tokens.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-password">Password</Label>
            <PasswordInput
              id="cp-password"
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              minLength={12}
              placeholder="At least 12 characters"
              required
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">Confirm password</Label>
            <PasswordInput
              id="cp-confirm"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError(null);
              }}
              minLength={12}
              placeholder="Repeat your password"
              required
            />
          </div>

          {error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 rounded-[12px]"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
            >
              <AnimatedIcon kind="arrow-left" className="size-4" />
              Back
            </Button>
            <Button type="submit" className="h-10 flex-1 rounded-[12px]">
              Continue
              <AnimatedIcon kind="arrow-right" className="size-4" />
            </Button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleFinish} className="space-y-4">
          <div className="space-y-2">
            <Label>Profile picture</Label>
            {hasGooglePhoto ? (
              <button
                type="button"
                onClick={() => setImage(user.image)}
                className={`flex w-full items-center gap-3 rounded-[12px] border p-2.5 text-left transition-colors ${
                  image === user.image
                    ? "border-primary bg-accent ring-1 ring-primary"
                    : "border-border hover:bg-secondary/60"
                }`}
              >
                <img
                  src={user.image}
                  alt="Current Google profile"
                  className="size-9 rounded-full border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">Keep current Google photo</p>
                  <p className="text-[11px] text-muted-foreground">
                    Use your existing Google profile picture
                  </p>
                </div>
                {image === user.image ? (
                  <AnimatedIcon
                    kind="check-circle"
                    active
                    className="size-4 shrink-0 text-primary"
                  />
                ) : null}
              </button>
            ) : null}

            <ProfilePictureEditor
              name={name || username || user.email}
              value={image}
              onChange={setImage}
              cloudinaryEnabled={cloudinaryEnabled}
            />

            <AvatarPicker value={image} onChange={setImage} cloudinaryEnabled={false} />
          </div>

          {error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 rounded-[12px]"
              onClick={() => {
                setError(null);
                setStep(2);
              }}
            >
              <AnimatedIcon kind="arrow-left" className="size-4" />
              Back
            </Button>
            <ActionButton
              type="submit"
              fullWidth
              status={submitStatus}
              className="h-10 flex-1 rounded-[12px]"
            >
              <AnimatedIcon kind="user-check" className="size-4" />
              Finish setup
            </ActionButton>
          </div>
        </form>
      )}
    </div>
  );
}
