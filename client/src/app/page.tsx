import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DemoResetRail } from "@/Components/Landing/DemoResetRail";
import { LandingStorySections } from "@/Components/Landing/LandingStorySections";
import { ScrollTimelineDemo } from "@/Components/Landing/ScrollTimelineDemo";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { PageReveal } from "@/Components/Motion/MotionPrimitives";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { Button } from "@/Components/Ui/Button";
import { getPublicEnv } from "@/Lib/Config/Public";
import { buildPageMetadata, OG_IMAGES } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "IdleDesk — AI Agent Limit Time Scheduler & Reset Alarm",
    description:
      "An AI agent limit time scheduler and reset alarm. Set when Claude Code, Cursor, or Antigravity resets and get notified via email or in-app alerts.",
    path: "/",
    ogImage: OG_IMAGES.home,
    ogAlt: "IdleDesk AI agent limit time scheduler and reset alarm",
  });
}

export default function LandingPage() {
  const { NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_SITE_URL } = getPublicEnv();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: NEXT_PUBLIC_APP_NAME,
      alternateName: "IdleDesk AI Agent Limit Time Scheduler",
      url: NEXT_PUBLIC_SITE_URL,
      description:
        "AI agent limit time scheduler and reset alarm for Claude Code, Cursor, Codex, and Antigravity with email and in-app notifications.",
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: NEXT_PUBLIC_APP_NAME,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: NEXT_PUBLIC_SITE_URL,
      description:
        "Self-hostable AI agent limit time scheduler that works like a reset alarm—set your cooldown time once and get notified via email or in-app alert when your quota resets.",
      featureList: [
        "5-hour, weekly, and monthly AI agent limit reset timers",
        "Automated email and in-app reset alarm notifications",
        "Separate model-group tracking for Antigravity, Claude Code, and Cursor",
        "Read-only embeddable countdown widgets",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What is IdleDesk?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "IdleDesk is an AI agent limit time scheduler and reset alarm. You set the reset time for your coding agent's 5-hour, weekly, or monthly limit, and IdleDesk counts down and notifies you via email or in-app alert when your quota is ready.",
          },
        },
        {
          "@type": "Question",
          name: "Does IdleDesk connect to my AI provider API keys?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. IdleDesk never asks for AI provider keys, tokens, or prompts. You only record the reset time shown in your tool and IdleDesk handles the countdown and alerts.",
          },
        },
        {
          "@type": "Question",
          name: "How do email and in-app reset notifications work?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "When you enable alerts on a timer, IdleDesk sends an in-app bell notification and an email reminder before a limit resets (Soon), on the reset day (Today), and the moment the cooldown finishes (Reset).",
          },
        },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <PageReveal className="flex flex-col gap-6">
          <section className="max-w-2xl space-y-2.5">
            <h1 className="text-[28px] font-semibold tracking-tight sm:text-[40px] sm:leading-[1.12]">
              Set an alarm for when your AI agent limits reset.
            </h1>
            <p className="text-[16px] text-muted-foreground">
              IdleDesk is an AI agent limit time scheduler. Set your 5-hour, weekly, or monthly
              reset time once and get notified by email or in-app alert the moment your quota is
              ready.
            </p>
          </section>

          <DemoResetRail />

          <ScrollTimelineDemo />

          <LandingStorySections />

          <section aria-label="Frequently asked questions" className="space-y-3">
            <h2 className="text-[16px] font-semibold">Frequently asked questions</h2>
            <div className="divide-y divide-border overflow-hidden rounded-[20px] border border-border bg-card">
              <div className="px-4 py-3.5 space-y-1">
                <h3 className="text-[14px] font-semibold text-foreground">What is IdleDesk?</h3>
                <p className="text-[13px] text-muted-foreground">
                  IdleDesk is an AI agent limit time scheduler and reset alarm. You set the reset
                  time for your coding agent&apos;s 5-hour, weekly, or monthly limit, and IdleDesk
                  counts down and notifies you via email or in-app alert when your quota is ready.
                </p>
              </div>
              <div className="px-4 py-3.5 space-y-1">
                <h3 className="text-[14px] font-semibold text-foreground">
                  Does IdleDesk connect to my AI provider API keys?
                </h3>
                <p className="text-[13px] text-muted-foreground">
                  No. IdleDesk never asks for AI provider keys, tokens, or prompts. You only record
                  the reset time shown in your tool and IdleDesk handles the countdown and alerts.
                </p>
              </div>
              <div className="px-4 py-3.5 space-y-1">
                <h3 className="text-[14px] font-semibold text-foreground">
                  How do email and in-app reset notifications work?
                </h3>
                <p className="text-[13px] text-muted-foreground">
                  When you enable alerts on a timer, IdleDesk sends an in-app bell notification and
                  an email reminder before a limit resets (Soon), on the reset day (Today), and the
                  moment the cooldown finishes (Reset).
                </p>
              </div>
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
                  <AnimatedIcon kind="arrow-right" className="size-4" />
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button variant="outline" size="lg">
                  Create account
                </Button>
              </Link>
            </div>
          </section>
        </PageReveal>
      </main>
    </div>
  );
}
