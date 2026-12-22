import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { DemoResetRail } from "@/Components/Landing/DemoResetRail";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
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
              <span className="text-[16px] font-semibold tracking-tight">
                {NEXT_PUBLIC_APP_NAME}
              </span>
            </span>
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

        <section className="grid gap-6 rounded-[20px] border border-border bg-card p-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <h2 className="text-[16px] font-semibold">Alerts before you stall</h2>
            <p className="text-[14px] text-muted-foreground">
              Get in-app and email reminders when a quota resets today, soon, or is ready again—with
              quiet hours and one-click unsubscribe.
            </p>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-[16px] font-semibold">Embeddable timer widget</h2>
            <p className="text-[14px] text-muted-foreground">
              Create a read-only widget token and drop a live countdown iframe into Notion, a
              dashboard, or your phone home screen.
            </p>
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
