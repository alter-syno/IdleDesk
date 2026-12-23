import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DemoResetRail } from "@/Components/Landing/DemoResetRail";
import { ScrollTimelineDemo } from "@/Components/Landing/ScrollTimelineDemo";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { Button } from "@/Components/Ui/Button";
import { getPublicEnv } from "@/Lib/Config/Public";
import { buildPageMetadata, OG_IMAGES } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "IdleDesk — Know When Your AI Coding Limits Reset",
    description:
      "Track 5-hour windows and weekly quotas for Claude Code, Cursor, Codex, and Antigravity in one live reset rail with alerts and embeddable widgets.",
    path: "/",
    ogImage: OG_IMAGES.home,
    ogAlt: "IdleDesk reset rail showing AI coding agent cooldowns",
  });
}

export default function LandingPage() {
  const { NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_SITE_URL } = getPublicEnv();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: NEXT_PUBLIC_APP_NAME,
      url: NEXT_PUBLIC_SITE_URL,
      description:
        "Track 5-hour windows and weekly quotas for Claude Code, Cursor, Codex, and Antigravity.",
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: NEXT_PUBLIC_APP_NAME,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: NEXT_PUBLIC_SITE_URL,
      description:
        "Self-hostable tracker for AI coding agent limit resets with live countdowns, email/in-app alerts, and embeddable timer widgets.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-w-0 shrink-0 items-center gap-2">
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

          <div className="flex shrink-0 items-center gap-2">
            <ThemeSwitch />
            <Link href="/sign-in">
              <Button size="sm">Sign in</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6">
        <section className="max-w-2xl space-y-3">
          <h1 className="text-[28px] font-semibold tracking-tight sm:text-[40px] sm:leading-[1.12]">
            Know when your AI coding limits reset.
          </h1>
          <p className="text-[16px] text-muted-foreground">
            Track 5-hour windows and weekly quotas across Claude Code, Cursor, Codex, and
            Antigravity in one calm reset rail.
          </p>
        </section>

        <DemoResetRail />

        <ScrollTimelineDemo />

        <section className="grid items-center gap-6 rounded-[20px] border border-border bg-card p-5 sm:p-6 md:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-[16px] font-semibold">Alerts before you stall</h2>
              <p className="text-[14px] text-muted-foreground">
                Get in-app and email reminders when a quota resets today, soon, or is ready
                again—with quiet hours and one-click unsubscribe.
              </p>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[16px] font-semibold">Embeddable timer widget</h2>
              <p className="text-[14px] text-muted-foreground">
                Create a read-only widget token and drop a live countdown iframe into Notion, a
                dashboard, or your phone home screen.
              </p>
            </div>
          </div>
          <div className="overflow-hidden rounded-[12px] border border-border bg-secondary/40">
            <Image
              src="/brand/home-hero.png"
              alt="IdleDesk reset rail workspace showing live agent cooldown timers"
              width={1600}
              height={1000}
              className="h-auto w-full object-cover"
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[16px] font-semibold">How AI coding limits reset</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link
              href="/guides/claude-code-limits"
              className="rounded-[16px] border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
            >
              <h3 className="text-[14px] font-semibold">Claude Code limits</h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Rolling 5-hour session windows, fixed weekly caps, and Pro vs. Max multipliers.
              </p>
            </Link>
            <Link
              href="/guides/cursor-limits"
              className="rounded-[16px] border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
            >
              <h3 className="text-[14px] font-semibold">Cursor limits</h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Compute usage pools, Pro and Ultra tiers, and monthly billing-cycle resets.
              </p>
            </Link>
            <Link
              href="/guides/antigravity-limits"
              className="rounded-[16px] border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
            >
              <h3 className="text-[14px] font-semibold">Antigravity limits</h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Free weekly Gemini quotas vs. Google AI Pro and Ultra 5-hour and weekly pools.
              </p>
            </Link>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-border bg-secondary/50 px-6 py-5">
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight">
              Ready to track your agents?
            </h2>
            <p className="text-[14px] text-muted-foreground">
              Sign in with Google or email to save your timers and enable alerts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button size="lg">
                Sign in
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button variant="outline" size="lg">
                Create account
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
