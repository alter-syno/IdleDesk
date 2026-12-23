import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { PageReveal } from "@/Components/Motion/MotionPrimitives";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { Button } from "@/Components/Ui/Button";
import { getPublicEnv } from "@/Lib/Config/Public";
import { buildPageMetadata, OG_IMAGES } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "How Cursor Usage Limits Reset",
    description:
      "Learn how Cursor compute usage pools, Pro and Ultra tiers, and monthly billing-cycle resets work.",
    path: "/guides/cursor-limits",
    ogImage: OG_IMAGES.cursorLimits,
    ogAlt: "How Cursor usage limits reset guide",
    type: "article",
  });
}

export default function CursorLimitsGuidePage() {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <Image
              src="/brand/idledesk-icon.png"
              alt={NEXT_PUBLIC_APP_NAME}
              width={28}
              height={28}
              priority
              className="size-7 rounded-[8px]"
            />
            <span className="text-[16px] font-semibold tracking-tight">{NEXT_PUBLIC_APP_NAME}</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <Link href="/sign-in">
              <Button size="sm">Sign in</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <PageReveal className="space-y-8">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
            >
              <AnimatedIcon kind="arrow-left" className="size-3.5" />
              Back to {NEXT_PUBLIC_APP_NAME}
            </Link>
            <h1 className="text-[28px] font-semibold tracking-tight sm:text-[36px]">
              How Cursor Usage Limits Reset
            </h1>
            <p className="text-[14px] text-muted-foreground">
              Last checked against official Cursor documentation: December 23, 2026
            </p>
          </div>

          <article className="space-y-6 rounded-[20px] border border-border bg-card p-6 text-[14px] leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Compute pools instead of flat counts</h2>
              <p className="text-muted-foreground">
                Cursor shifted from legacy flat 500-request limits to a token-weighted compute pool.
                Chat messages, inline edits, and multi-file Agent loops draw from your included
                monthly pool based on model cost and context size.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Pro vs. Ultra tiers</h2>
              <p className="text-muted-foreground">
                Pro provides a standard monthly included pool with unlimited tab completions and
                Auto-mode fallbacks. Ultra ($200/month) expands the included pool significantly for
                heavy frontier model usage across Claude, GPT, Gemini, and Composer.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">When the pool resets</h2>
              <p className="text-muted-foreground">
                On standard monthly plans, your included usage pool resets on your monthly billing
                cycle date. Once exhausted before renewal, requests either fall back to Auto mode or
                bill against configured overage spend caps.
              </p>
            </section>
          </article>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-border bg-secondary/50 p-5">
            <p className="text-[14px] font-medium">
              Keep your Cursor monthly reset date visible alongside your 5-hour tools.
            </p>
            <Link href="/sign-in">
              <Button>
                Open IdleDesk
                <AnimatedIcon kind="arrow-right" className="size-4" />
              </Button>
            </Link>
          </div>
        </PageReveal>
      </main>
    </div>
  );
}
