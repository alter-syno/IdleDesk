import { ArrowRight, Bell, Clock, Code2 } from "lucide-react";
import Link from "next/link";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { getPublicEnv } from "@/Lib/Config/Public";

export default function LandingPage() {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-w-0 shrink-0 items-center gap-2">
            <img
              src="/Brand/IdleDeskWordmark.svg"
              alt={NEXT_PUBLIC_APP_NAME}
              className="h-5 w-auto sm:h-6 dark:hidden"
            />
            <span className="hidden items-center gap-2 dark:inline-flex">
              <img src="/Brand/IdleDeskAppIcon.svg" alt={NEXT_PUBLIC_APP_NAME} className="size-6" />
              <span className="text-sm font-semibold tracking-tight">{NEXT_PUBLIC_APP_NAME}</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeSwitch />
            <Link href="/sign-in" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 py-14 sm:px-6">
        <section className="max-w-2xl space-y-5">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Know exactly when your AI coding agents reset.
          </h1>
          <p className="text-base text-muted-foreground">
            Track 5-hour session windows, weekly pools, and monthly quotas across every coding
            assistant in one calm list. Get notified before your limits clear.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/sign-up">
              <Button size="lg">
                Create free account
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
        </section>

        <section aria-label="Product preview" className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live reset queue
            </span>
            <Badge variant="outline">Soonest first</Badge>
          </div>
          <div className="divide-y divide-border">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-xs font-semibold">
                  C
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium">Codex</span>
                    <Badge>5-hour</Badge>
                    <Badge variant="ready">Ready</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Tasks · Available now</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-sm font-medium text-ready">Ready</span>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-xs font-semibold">
                  C
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium">Claude Code</span>
                    <Badge>5-hour</Badge>
                    <Badge variant="soon">Soon</Badge>
                    <Badge variant="outline">Today</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Session · Resets today</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-sm font-medium tabular-nums">18m 42s</span>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-xs font-semibold">
                  C
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium">Cursor</span>
                    <Badge>Monthly</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Fast requests · Fixed monthly</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-sm font-medium tabular-nums">6d 4h 12m</span>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4 space-y-1.5">
            <Clock className="size-4 text-foreground" />
            <h2 className="text-sm font-semibold">Accurate window timers</h2>
            <p className="text-xs text-muted-foreground">
              Start 5-hour windows on first use and keep weekly or monthly resets aligned to your
              local timezone.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-1.5">
            <Bell className="size-4 text-foreground" />
            <h2 className="text-sm font-semibold">In-app and email alerts</h2>
            <p className="text-xs text-muted-foreground">
              Get reminded when a limit resets today, soon, or is ready—with quiet hours and
              one-click unsubscribe.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-1.5">
            <Code2 className="size-4 text-foreground" />
            <h2 className="text-sm font-semibold">Embeddable widgets</h2>
            <p className="text-xs text-muted-foreground">
              Pin live reset timers to Notion, iOS Scriptable, Android home screens, or any iframe.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
