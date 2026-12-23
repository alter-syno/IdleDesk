"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { RollingNumber } from "@/Components/Motion/RollingNumber";
import { formatCountdown, formatLimitTypeLabel } from "@/Lib/Limits/Format";
import type { PublicWidget } from "@/Types/Contract";

export function EmbedLiveWidget({
  appName,
  initialItems,
  initialError,
  theme,
  size,
  agentFilter,
}: {
  appName: string;
  initialItems: PublicWidget["items"];
  initialError: boolean;
  theme: "light" | "dark";
  size: "compact" | "standard" | "wide";
  agentFilter: string[];
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isDark = theme === "dark";

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const visibleItems =
    agentFilter.length > 0
      ? initialItems.filter((item) =>
          agentFilter.some((f) => f.toLowerCase() === item.agentName.toLowerCase())
        )
      : initialItems;

  const paddingClass = size === "compact" ? "p-2" : size === "wide" ? "p-4" : "p-3";

  return (
    <div
      className={
        isDark
          ? `min-h-screen bg-[#101114] text-[#fafafa] ${paddingClass}`
          : `min-h-screen bg-white text-[#101114] ${paddingClass}`
      }
    >
      <div
        className={`rounded-xl border ${
          isDark ? "border-white/15 bg-[#16181d]" : "border-neutral-200 bg-white"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-3 py-2 ${
            isDark ? "border-white/15" : "border-neutral-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <Image
              src="/brand/idledesk-icon.png"
              alt={appName}
              width={16}
              height={16}
              className="size-4 rounded-[4px]"
            />
            <span className="text-xs font-semibold">{appName}</span>
          </div>
          <span className="text-[10px] opacity-60">Live · 60s sync</span>
        </div>

        {initialError ? (
          <p className="p-3 text-xs opacity-70">Widget token not found or revoked.</p>
        ) : visibleItems.length === 0 ? (
          <p className="p-3 text-xs opacity-70">No limits tracked.</p>
        ) : (
          <div className={`divide-y ${isDark ? "divide-white/10" : "divide-neutral-200"}`}>
            {visibleItems.map((item, idx) => (
              <div
                key={`${item.agentName}-${item.scope}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <AgentLogo name={item.agentName} logoUrl={item.logoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.agentName}</p>
                    <p className="truncate text-[10px] opacity-65">
                      {item.scope} · {formatLimitTypeLabel(item.type)}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-medium tabular-nums ${
                    item.status === "READY" ? "text-[#22c55e]" : ""
                  }`}
                >
                  {item.status === "READY" ? (
                    "Ready"
                  ) : (
                    <RollingNumber text={formatCountdown(item.nextResetAt, nowMs)} />
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
