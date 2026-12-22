"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Info, Lock, Sparkles, UserCheck } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { ProfilePictureEditor } from "@/Components/Forms/ProfilePictureEditor";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { AVATAR_PATHS } from "@/Lib/Auth/Avatars";

interface CompleteProfileModalProps {
  user: {
    name: string;
    username: string;
    email: string;
    image: string;
  };
  cloudinaryEnabled: boolean;
}

export function CompleteProfileModal({ user, cloudinaryEnabled }: CompleteProfileModalProps) {
  const router = useRouter();
  const { update } = useSession();
  const hasGooglePhoto = user.image.startsWith("https://lh3.googleusercontent.com/");

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(user.name || "");
  const [username, setUsername] = useState(user.username || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [image, setImage] = useState(user.image || AVATAR_PATHS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleNextFromStep1() {
    setError(null);
    if (!name.trim()) {
      setError("Display name is required.");
      return;
    }
    if (!/^[a-z0-9_-]{3,30}$/.test(username.trim().toLowerCase())) {
      setError("Username must be 3-30 lowercase characters (a-z, 0-9, _, -).");
      return;
    }
    setUsername(username.trim().toLowerCase());
    setStep(2);
  }

  function handleNextFromStep2() {
    setError(null);
    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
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
    setSubmitting(true);
    try {
      const res = await fetch("/api/account/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          password,
          image,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setError(data?.error?.message ?? "Could not save profile.");
        setSubmitting(false);
        return;
      }

      await update();
      toast.success("Profile completed");
      router.refresh();
    } catch {
      setError("Could not save profile. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-md rounded-[20px] border border-border bg-card p-6 shadow-xl"
      >
        <div className="mb-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[13px] font-medium text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Step {step} of 3
            </span>
            <Tooltip content="All fields are required so you can sign in with either Google or your password and receive personalized alerts.">
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground cursor-help">
                <Info className="size-3.5" />
                Why is this required?
              </span>
            </Tooltip>
          </div>
          <h2 id="complete-profile-title" className="text-lg font-semibold tracking-tight">
            Complete your profile
          </h2>
          <p className="text-xs text-muted-foreground">
            Finish setting up <span className="font-medium text-foreground">{user.email}</span> to
            unlock your workspace.
          </p>

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full transition-colors ${
                  idx <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        <form onSubmit={handleFinish} className="space-y-4">
          {step === 1 ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="cp-name">Display name</Label>
                  <Tooltip content="Shown in the sidebar and in your email alert greetings.">
                    <Info className="size-3 text-muted-foreground" />
                  </Tooltip>
                </div>
                <Input
                  id="cp-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="cp-username">Username</Label>
                  <Tooltip content="3-30 lowercase letters, numbers, underscores, or hyphens.">
                    <Info className="size-3 text-muted-foreground" />
                  </Tooltip>
                </div>
                <Input
                  id="cp-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="alex_dev"
                  required
                />
              </div>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}

              <Button type="button" className="w-full" onClick={handleNextFromStep1}>
                Continue
                <ArrowRight className="size-4" />
              </Button>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-3">
              <div className="rounded-md border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-start gap-2">
                <Lock className="size-3.5 shrink-0 mt-0.5 text-foreground" />
                <span>
                  Set a password (12+ characters) for sensitive actions like deleting your account
                  or managing embed tokens.
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cp-password">Password (12+ characters)</Label>
                <PasswordInput
                  id="cp-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={12}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cp-confirm">Confirm password</Label>
                <PasswordInput
                  id="cp-confirm"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={12}
                  required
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
                    setStep(1);
                  }}
                >
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
                <Button type="button" className="flex-1" onClick={handleNextFromStep2}>
                  Continue
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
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
                      <p className="text-xs font-medium text-foreground">
                        Keep current Google photo
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Use your existing Google profile picture
                      </p>
                    </div>
                    {image === user.image ? (
                      <CheckCircle2 className="size-4 shrink-0 text-primary" />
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
                <Button type="submit" className="flex-1" disabled={submitting}>
                  <UserCheck className="size-4" />
                  {submitting ? "Saving..." : "Finish setup"}
                </Button>
              </div>
            </div>
          ) : null}
        </form>
      </motion.div>
    </div>
  );
}
