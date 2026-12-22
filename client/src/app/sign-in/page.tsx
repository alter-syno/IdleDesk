import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { SignInForm } from "@/Components/Forms/SignInForm";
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="grid w-full max-w-4xl items-center gap-10 md:grid-cols-2">
        <div className="flex justify-center">
          <Suspense
            fallback={<div className="h-72 w-full max-w-sm animate-pulse rounded-lg bg-muted/40" />}
          >
            <SignInForm googleEnabled={isGoogleConfigured(env)} allowSignup={env.ALLOW_SIGNUP} />
          </Suspense>
        </div>
        <div className="hidden overflow-hidden rounded-[20px] border border-border bg-card md:block">
          <Image
            src="/brand/auth-visual.png"
            alt="IdleDesk reset rail and timer overview"
            width={1200}
            height={1500}
            className="h-auto w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
