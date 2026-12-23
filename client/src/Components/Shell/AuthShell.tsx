import Link from "next/link";
import type { ReactNode } from "react";
import { AuthDialProvider } from "@/Components/Shell/AuthDialContext";
import { AuthFormTransition } from "@/Components/Shell/AuthFormTransition";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { ResetDial } from "@/Components/Shell/ResetDial";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";

interface AuthLayoutProps {
  children: ReactNode;
  showVisual?: boolean;
  hideHeaderLinks?: boolean;
}

export function AuthLayout({
  children,
  showVisual = true,
  hideHeaderLinks = false,
}: AuthLayoutProps) {
  return (
    <AuthDialProvider>
      <div className="min-h-screen bg-background text-foreground">
        <div
          className={
            showVisual
              ? "grid min-h-screen grid-cols-1 min-[900px]:grid-cols-[45%_55%]"
              : "flex min-h-screen flex-col"
          }
        >
          <div className="flex min-h-screen flex-col">
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-5 sm:px-8">
              <Link href="/" className="inline-flex items-center">
                <BrandMark priority />
              </Link>
              <div className="flex items-center gap-2">
                <ThemeSwitch />
                {!hideHeaderLinks && (
                  <Link
                    href="/"
                    className="rounded-[10px] border border-border px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    Home
                  </Link>
                )}
              </div>
            </header>

            {showVisual && (
              <div className="shrink-0 min-[900px]:hidden">
                <ResetDial compact />
              </div>
            )}

            <main className="flex flex-1 items-start justify-center px-5 pt-6 pb-10 sm:px-10 min-[900px]:items-center min-[900px]:py-8">
              <div className="mx-auto w-full max-w-[440px]">
                <AuthFormTransition>{children}</AuthFormTransition>
              </div>
            </main>
          </div>

          {showVisual && (
            <aside className="hidden min-h-screen border-l border-border min-[900px]:flex">
              <ResetDial />
            </aside>
          )}
        </div>
      </div>
    </AuthDialProvider>
  );
}

export const AuthShell = AuthLayout;
