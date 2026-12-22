"use client";

import { ArrowRight, Info, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { GoogleIcon } from "@/Components/Shell/GoogleIcon";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { Tooltip } from "@/Components/Ui/Tooltip";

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

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <Link href="/" className="inline-flex justify-center">
          <BrandMark />
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to manage your AI coding agent timers and alerts.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
        {googleEnabled ? (
          <>
            <Tooltip content="Automatically signs in or creates your account with Google.">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full gap-2.5 font-medium"
                onClick={() => signIn("google", { callbackUrl })}
              >
                <GoogleIcon className="size-4" />
                Continue with Google
              </Button>
            </Tooltip>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                or email
              </span>
              <div className="flex-grow border-t border-border" />
            </div>
          </>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="signin-email">Email</Label>
              <Tooltip content="The email address associated with your workspace account.">
                <Info className="size-3 text-muted-foreground" />
              </Tooltip>
            </div>
            <Input
              id="signin-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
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
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="signin-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="h-10 w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
            <ArrowRight className="size-4" />
          </Button>
        </form>

        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-[#5BB8FF]" />
          <span>Protected by rate limiting and Argon2id</span>
        </div>
      </div>

      {allowSignup ? (
        <p className="text-center text-xs text-muted-foreground">
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-foreground underline">
            Create an account
          </Link>
        </p>
      ) : null}
    </div>
  );
}
