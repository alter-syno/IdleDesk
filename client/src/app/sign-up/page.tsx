import type { Metadata } from "next";
import { SignUpForm } from "@/Components/Forms/SignUpForm";
import { AuthShell } from "@/Components/Shell/AuthShell";
import { getEnv, isCloudinaryConfigured, isGoogleConfigured } from "@/Lib/Config/Env";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Create account",
    description: "Create an IdleDesk account to track AI coding agent limits and alerts.",
    path: "/sign-up",
    noindex: true,
  });
}

export default function SignUpPage() {
  const env = getEnv();
  return (
    <AuthShell>
      <SignUpForm
        googleEnabled={isGoogleConfigured(env)}
        cloudinaryEnabled={isCloudinaryConfigured(env)}
        allowSignup={env.ALLOW_SIGNUP}
      />
    </AuthShell>
  );
}
