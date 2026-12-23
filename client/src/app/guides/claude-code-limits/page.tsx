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
    title: "How Claude Code Limits Reset",
    description:
      "Understand Claude Code 5-hour rolling session windows, fixed weekly caps, Pro vs. Max multipliers, and how to track resets.",
    path: "/guides/claude-code-limits",
    ogImage: OG_IMAGES.claudeCodeLimits,
    ogAlt: "How Claude Code limits reset guide",
    type: "article",
  });
}

export default function ClaudeCodeLimitsGuidePage() {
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
              How Claude Code Limits Reset
            </h1>
            <p className="text-[14px] text-muted-foreground">
              Last checked against official Anthropic documentation: December 23, 2026
            </p>
          </div>

          <article className="space-y-6 rounded-[20px] border border-border bg-card p-6 text-[14px] leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Shared usage pool</h2>
              <p className="text-muted-foreground">
                Claude Code shares the same unified usage budget as claude.ai and Claude Desktop.
                Every turn resends conversation history, project instructions (
                <code>CLAUDE.md</code>
                ), file reads, and tool call diffs, so long sessions consume quota faster than
                single-turn chat prompts.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">5-hour rolling session window</h2>
              <p className="text-muted-foreground">
                The 5-hour window starts when you send your first prompt in an idle session and
                resets completely 5 hours later. It does not auto-restart until you send a new
                message after the cooldown finishes.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Fixed weekly cap</h2>
              <p className="text-muted-foreground">
                Paid plans also enforce a separate weekly usage cap on a fixed schedule tied to your
                account. Claude Max provides 5x the capacity of Claude Pro across both the 5-hour
                window and the weekly cap.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[20px] font-semibold">Checking and tracking resets</h2>
              <p className="text-muted-foreground">
                Inside Claude Code you can inspect usage in Settings &gt; Usage or with{" "}
                <code>/cost</code>. Track your 5-hour and weekly reset times in{" "}
                {NEXT_PUBLIC_APP_NAME} so you get an alert before you stall.
              </p>
            </section>
          </article>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-border bg-secondary/50 p-5">
            <p className="text-[14px] font-medium">
              Track your Claude Code 5-hour and weekly timers in one rail.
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
