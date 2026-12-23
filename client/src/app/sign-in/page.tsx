import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/Components/Forms/SignInForm";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { getEnv, isGoogleConfigured } from "@/Lib/Config/Env";
import { buildPageMetadata, OG_IMAGES } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Sign in",
    description:
      "Sign in to IdleDesk with Google or email to track AI coding agent cooldowns and manage alerts.",
    path: "/sign-in",
    ogImage: OG_IMAGES.signIn,
    ogAlt: "Sign in to IdleDesk",
    noindex: true,
  });
}

export default function SignInPage() {
  const env = getEnv();
  return (
    <AuthShell>
      <Suspense
        fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-[20px] bg-muted/40" />}
      >
        <SignInForm googleEnabled={isGoogleConfigured(env)} allowSignup={env.ALLOW_SIGNUP} />
      </Suspense>
    </AuthShell>
  );
}
