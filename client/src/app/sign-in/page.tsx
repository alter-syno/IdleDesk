import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/Components/Forms/SignInForm";
import { getEnv, isGoogleConfigured } from "@/Lib/Config/Env";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  const env = getEnv();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Suspense
        fallback={<div className="h-72 w-full max-w-sm animate-pulse rounded-lg bg-muted/40" />}
      >
        <SignInForm googleEnabled={isGoogleConfigured(env)} allowSignup={env.ALLOW_SIGNUP} />
      </Suspense>
    </div>
  );
}
