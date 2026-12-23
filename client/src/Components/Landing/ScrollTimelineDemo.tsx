"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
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
    windowLabel: "5-hour rolling window",
    readyAtHour: 1.5,
  },
  {
    id: "cursor",
    name: "Cursor",
    presetKey: "cursor",
    windowLabel: "Fast requests pool",
    readyAtHour: 3.1,
  },
  {
    id: "antigravity",
    name: "Antigravity",
    presetKey: "antigravity",
    windowLabel: "Gemini 5-hour quota",
    readyAtHour: 4.4,
  },
] as const;

export function ScrollTimelineDemo() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const [elapsedHour, setElapsedHour] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 16%",
            end: "+=520",
            pin: true,
            scrub: 0.35,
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
          y: 18,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            once: true,
          },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference) and (max-width: 767px)", () => {
        gsap.from(".gsap-seq-card", {
          opacity: 0,
          y: 14,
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

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Scroll-driven reset timeline"
      className="rounded-[20px] border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AnimatedIcon kind="clock" className="size-4 text-primary" />
          <h2 className="text-[16px] font-semibold">Watch quotas clear as time moves</h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Scroll timeline</Badge>
          <span className="font-mono text-[13px] font-medium tabular-nums text-muted-foreground">
            +{elapsedHour.toFixed(1)}h / +5.0h
          </span>
        </div>
      </div>

      <p className="mt-1.5 text-[14px] text-muted-foreground">
        Scroll to scrub ahead along the 5-hour rail and see each agent unlock in order.
      </p>

      <div
        ref={trackRef}
        className="relative mt-5 rounded-[14px] border border-border bg-secondary/40 p-4"
      >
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
  );
}
