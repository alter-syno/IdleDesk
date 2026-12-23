"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Badge } from "@/Components/Ui/Badge";
import { cn } from "@/Lib/Utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TIMELINE_AGENTS = [
  {
    id: "claude",
    name: "Claude Code",
    presetKey: "claude-code",
    windowLabel: "5-hour rolling session window",
    readyAtHour: 1.5,
  },
  {
    id: "codex",
    name: "Codex",
    presetKey: "codex",
    windowLabel: "5-hour task window",
    readyAtHour: 3.1,
  },
  {
    id: "antigravity",
    name: "Antigravity",
    presetKey: "antigravity",
    windowLabel: "5-hour Gemini quota (Pro / Ultra)",
    readyAtHour: 4.4,
  },
] as const;

export function ScrollTimelineDemo() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const [elapsedHour, setElapsedHour] = useState(0);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(refresh).catch(() => {});
    }
    window.addEventListener("load", refresh);
    return () => window.removeEventListener("load", refresh);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 14%",
            end: "+=420",
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            scrub: 0.3,
            onUpdate: (self) => {
              setElapsedHour(Number((self.progress * 5).toFixed(1)));
            },
          },
        });

        tl.to(
          scrubberRef.current,
          {
            left: "100%",
            ease: "none",
          },
          0
        );

        gsap.from(".gsap-seq-card", {
          opacity: 0,
          y: 16,
          duration: 0.4,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 85%",
            once: true,
          },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference) and (max-width: 767px)", () => {
        gsap.from(".gsap-seq-card", {
          y: 10,
          duration: 0.35,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 95%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: wrapperRef }
  );

  return (
    <div ref={wrapperRef} className="w-full">
      <section
        ref={sectionRef}
        aria-label="Scroll-driven 5-hour reset timeline"
        className="w-full rounded-[20px] border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AnimatedIcon kind="clock" className="size-4 text-primary" />
            <h2 className="text-[16px] font-semibold">Watch 5-hour quotas clear</h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Demo data</Badge>
            <span className="font-mono text-[13px] font-medium tabular-nums text-muted-foreground">
              +{elapsedHour.toFixed(1)}h / +5.0h
            </span>
          </div>
        </div>

        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Scroll to scrub along a 5-hour rail—only 5-hour windows appear here. Weekly and monthly
          resets live on their own rail.
        </p>

        <div className="relative mt-4 rounded-[14px] border border-border bg-secondary/40 p-4">
          <div className="mb-3 flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
            <span>Now</span>
            <span>+1h</span>
            <span>+2h</span>
            <span>+3h</span>
            <span>+4h</span>
            <span>+5h</span>
          </div>

          <div className="relative space-y-2.5">
            <div
              ref={scrubberRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 z-10 w-0.5 bg-primary"
            />

            {TIMELINE_AGENTS.map((agent) => {
              const pct = (agent.readyAtHour / 5) * 100;
              const isReady = elapsedHour >= agent.readyAtHour;
              return (
                <div
                  key={agent.id}
                  className="gsap-seq-card relative flex items-center justify-between gap-3 rounded-[12px] border border-border bg-background px-3.5 py-2.5"
                >
                  <div
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-l-[12px] transition-colors duration-200",
                      isReady ? "bg-ready/12" : "bg-primary/10"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative z-10 flex items-center gap-2.5">
                    <AgentLogo
                      name={agent.name}
                      logoUrl={null}
                      presetKey={agent.presetKey}
                      size="sm"
                    />
                    <div>
                      <p className="text-[13px] font-medium text-foreground">{agent.name}</p>
                      <p className="text-[12px] text-muted-foreground">{agent.windowLabel}</p>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center gap-2">
                    <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                      +{agent.readyAtHour}h
                    </span>
                    <Badge variant={isReady ? "ready" : "outline"}>
                      {isReady ? "Ready" : "Cooling"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
