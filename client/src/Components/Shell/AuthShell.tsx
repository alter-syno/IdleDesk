import { Clock, LockKeyhole, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";

interface AuthShellProps {
  children: ReactNode;
  showVisual?: boolean;
}

export function AuthShell({ children, showVisual = true }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <BrandMark priority />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <Link
              href="/"
              className="rounded-[10px] border border-border px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-8 sm:px-6">
        {showVisual ? (
          <div className="grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="flex justify-center">{children}</div>

            <aside className="hidden space-y-4 rounded-[20px] border border-border bg-card p-5 lg:block">
              <div className="overflow-hidden rounded-[14px] border border-border bg-white p-3">
                <Image
                  src="/brand/auth-visual.png"
                  alt="IdleDesk reset rail and timer overview"
                  width={1200}
                  height={1500}
                  className="mx-auto h-64 w-auto object-contain"
                />
              </div>

              <div className="space-y-2.5 text-[13px]">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">Live cooldown tracking:</span>{" "}
                    Monitor 5-hour rolling windows alongside weekly and monthly caps.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">No AI keys stored:</span> We only
                    store your profile and encrypted reset schedules.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">Hardened auth:</span> Rate-limited
                    endpoints and Argon2id password hashing.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="flex w-full justify-center">{children}</div>
        )}
      </main>
    </div>
  );
}
