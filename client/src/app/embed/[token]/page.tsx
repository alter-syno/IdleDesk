import { Suspense } from "react";
import { AgentLogo } from "@/Components/Agents/AgentLogo";
import { getAgentApi } from "@/Lib/Api/Client";
import { getPublicEnv } from "@/Lib/Config/Public";
import { formatCountdown, formatLimitTypeLabel } from "@/Lib/Limits/Format";

async function loadWidgetData(token: string) {
  let items: Awaited<ReturnType<ReturnType<typeof getAgentApi>["getPublicWidget"]>>["items"] = [];
  let error = false;
  try {
    const data = await getAgentApi().getPublicWidget(token);
    items = data.items;
  } catch {
    error = true;
  }
  return { items, error, nowMs: Date.now() };
}

async function EmbedWidgetInner({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ theme?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const theme = sp.theme === "dark" ? "dark" : "light";
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  const isDark = theme === "dark";
  const { items, error, nowMs } = await loadWidgetData(token);

  return (
    <div
      className={
        isDark
          ? "min-h-screen bg-[#0a0a0a] text-[#fafafa] p-3"
          : "min-h-screen bg-white text-[#0a0a0a] p-3"
      }
    >
      <meta httpEquiv="refresh" content="60" />
      <div
        className={`rounded-md border ${
          isDark ? "border-white/15 bg-[#121212]" : "border-neutral-200 bg-white"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-3 py-2 ${
            isDark ? "border-white/15" : "border-neutral-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <img
              src={isDark ? "/Brand/IdleDeskAppIcon.svg" : "/Brand/IdleDeskMark.svg"}
              alt={NEXT_PUBLIC_APP_NAME}
              className="size-4"
            />
            <span className="text-xs font-semibold">{NEXT_PUBLIC_APP_NAME}</span>
          </div>
          <span className="text-[10px] opacity-60">60s refresh</span>
        </div>

        {error ? (
          <p className="p-3 text-xs opacity-70">Widget token not found or revoked.</p>
        ) : items.length === 0 ? (
          <p className="p-3 text-xs opacity-70">No limits tracked.</p>
        ) : (
          <div className={`divide-y ${isDark ? "divide-white/10" : "divide-neutral-200"}`}>
            {items.map((item, idx) => (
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
                  {item.status === "READY" ? "Ready" : formatCountdown(item.nextResetAt, nowMs)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ theme?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-3 text-xs">Loading widget...</div>}>
      <EmbedWidgetInner params={params} searchParams={searchParams} />
    </Suspense>
  );
}
