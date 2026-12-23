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
    title: "How Antigravity Quotas Reset",
    description:
      "Compare Antigravity Free weekly Gemini limits with Google AI Pro and Ultra 5-hour and weekly pools across Gemini, Claude, and GPT.",
    path: "/guides/antigravity-limits",
    ogImage: OG_IMAGES.antigravityLimits,
    ogAlt: "How Antigravity quotas reset guide",
    type: "article",
  });
}

export default function AntigravityLimitsGuidePage() {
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
              How Antigravity Quotas Reset
            </h1>
            <p className="text-[14px] text-muted-foreground">
              Last checked against official Google Antigravity documentation: December 23, 2026
            </p>
          </div>

          <article className="space-y-6 rounded-[20px] border border-border bg-card p-6 text-[14px] leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Free and Google AI Plus plans</h2>
              <p className="text-muted-foreground">
                On the Free plan (and Google AI Plus), Antigravity includes weekly quotas for Gemini
                models only. Third-party partner models (Claude and GPT) and 5-hour refresh windows
                are not included on these tiers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Google AI Pro and Ultra plans</h2>
              <p className="text-muted-foreground">
                Google AI Pro and Google AI Ultra unlock separate 5-hour and weekly quota pools for
                Gemini models as well as partner Claude and GPT models. Each model family tracks its
                own timer independently so hitting one limit does not reset another.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Checking live usage</h2>
              <p className="text-muted-foreground">
                You can run <code>/usage</code> in the Antigravity CLI to inspect remaining
                percentages per model group, then mirror those reset times in {NEXT_PUBLIC_APP_NAME}
                .
              </p>
            </section>
          </article>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-border bg-secondary/50 p-5">
            <p className="text-[14px] font-medium">
              Track Gemini and Claude/GPT Antigravity pools separately in IdleDesk.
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
