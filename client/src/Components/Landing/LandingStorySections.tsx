"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Badge } from "@/Components/Ui/Badge";
import { MOTION_DURATION, MOTION_EASE } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

const GUIDES = [
  {
    id: "claude-code",
    name: "Claude Code",
    presetKey: "claude-code",
    href: "/guides/claude-code-limits",
    summary: "Rolling 5-hour session windows + fixed weekly caps (Pro & Max).",
    detail:
      "The 5-hour window starts on your first prompt after a reset, while the weekly cap resets on a fixed 7-day cadence.",
  },
  {
    id: "cursor",
    name: "Cursor",
    presetKey: "cursor",
    href: "/guides/cursor-limits",
    summary: "Monthly billing-cycle compute pool (Pro & Ultra).",
    detail:
      "Cursor resets on your monthly billing cycle rather than a 5-hour timer, so it belongs on the monthly rail.",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    presetKey: "antigravity",
    href: "/guides/antigravity-limits",
    summary: "Free weekly Gemini quota vs. Google AI Pro/Ultra 5-hour & weekly pools.",
    detail:
      "Free and Google AI Plus track weekly Gemini resets only. Pro and Ultra split Gemini and Claude/GPT into independent 5-hour and weekly timers.",
  },
] as const;

export function LandingStorySections() {
  const [expandedId, setExpandedId] = useState<string>("claude-code");
  const [embedTheme, setEmbedTheme] = useState<"light" | "dark">("dark");
  const reduced = useReducedMotion();

  return (
    <>
      <section
        aria-label="Alerts and embeddable widget demo"
        className="grid min-w-0 gap-5 rounded-[20px] border border-border bg-card p-5 sm:p-6 md:grid-cols-2"
      >
        <div className="flex min-w-0 flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <AnimatedIcon kind="bell" className="size-4 text-primary" />
              <h2 className="text-[16px] font-semibold">Alerts before you stall</h2>
            </div>
            <p className="text-[14px] text-muted-foreground">
              Get in-app and email reminders when a quota resets today, soon, or is ready again—with
              quiet hours and one-click unsubscribe.
            </p>
            <div className="space-y-2 rounded-[14px] border border-border bg-secondary/40 p-3">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-foreground">Claude Code · 5-hour</span>
                <Badge variant="soon">Soon · 15m left</Badge>
              </div>
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-foreground">Antigravity · Gemini</span>
                <Badge variant="ready">Ready now</Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AnimatedIcon kind="code" className="size-4 text-primary" />
              <h2 className="text-[16px] font-semibold">Embeddable widget</h2>
              <Badge variant="outline">Demo</Badge>
            </div>
            <div className="inline-flex rounded-[10px] border border-border bg-secondary p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setEmbedTheme("light")}
                className={cn(
                  "rounded-[8px] px-2.5 py-1 font-medium transition-colors",
                  embedTheme === "light" ? "bg-background text-foreground" : "text-muted-foreground"
                )}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => setEmbedTheme("dark")}
                className={cn(
                  "rounded-[8px] px-2.5 py-1 font-medium transition-colors",
                  embedTheme === "dark" ? "bg-background text-foreground" : "text-muted-foreground"
                )}
              >
                Dark
              </button>
            </div>
          </div>

          <div
            className={cn(
              "space-y-2 rounded-[14px] border p-3.5 transition-colors",
              embedTheme === "dark"
                ? "border-[#262932] bg-[#101114] text-[#f4f4f6]"
                : "border-[#e2e5ec] bg-white text-[#101114]"
            )}
          >
            <div className="flex items-center justify-between text-[12px] opacity-75">
              <span>IdleDesk · Read-only embed</span>
              <span>Live</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
              <span className="font-medium">Claude Code · 5h</span>
              <span className="font-mono tabular-nums font-semibold">3h 42m</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-medium">Cursor · Monthly</span>
              <span className="font-mono tabular-nums font-semibold">11d 6h</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Agent limit reset guides" className="space-y-3">
        <h2 className="text-[16px] font-semibold">How AI coding limits reset</h2>
        <div className="divide-y divide-border overflow-hidden rounded-[20px] border border-border bg-card">
          {GUIDES.map((guide) => {
            const isOpen = expandedId === guide.id;
            return (
              <div key={guide.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? "" : guide.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AgentLogo
                      name={guide.name}
                      logoUrl={null}
                      presetKey={guide.presetKey}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-foreground">{guide.name}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{guide.summary}</p>
                    </div>
                  </div>
                  <AnimatedIcon
                    kind="chevron-down"
                    open={isOpen}
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-colors",
                      isOpen && "text-foreground"
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduced ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-secondary/25 px-4 py-3 text-[13px]">
                        <p className="max-w-2xl text-muted-foreground">{guide.detail}</p>
                        <Link
                          href={guide.href}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          Read guide
                          <AnimatedIcon kind="arrow-right" className="size-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
