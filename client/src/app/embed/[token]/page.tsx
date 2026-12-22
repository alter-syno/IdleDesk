import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmbedLiveWidget } from "@/Components/Embeds/EmbedLiveWidget";
import { getAgentApi } from "@/Lib/Api/Client";
import { getPublicEnv } from "@/Lib/Config/Public";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Embedded timer widget",
    description: "Live AI coding agent limit countdown widget.",
    path: "/embeds",
    noindex: true,
  });
}

async function loadWidgetData(token: string) {
  let items: Awaited<ReturnType<ReturnType<typeof getAgentApi>["getPublicWidget"]>>["items"] = [];
  let error = false;
  try {
    const data = await getAgentApi().getPublicWidget(token);
    items = data.items;
  } catch {
    error = true;
  }
  return { items, error };
}

async function EmbedWidgetInner({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ theme?: string; size?: string; agents?: string }>;
}) {
  await connection();
  const { token } = await params;
  const sp = await searchParams;
  const theme = sp.theme === "dark" ? "dark" : "light";
  const size = sp.size === "compact" ? "compact" : sp.size === "wide" ? "wide" : "standard";
  const agentFilter = sp.agents
    ? sp.agents
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  const { items, error } = await loadWidgetData(token);

  return (
    <>
      <meta httpEquiv="refresh" content="60" />
      <EmbedLiveWidget
        appName={NEXT_PUBLIC_APP_NAME}
        initialItems={items}
        initialError={error}
        theme={theme}
        size={size}
        agentFilter={agentFilter}
      />
    </>
  );
}

export default function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ theme?: string; size?: string; agents?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-3 text-xs">Loading widget...</div>}>
      <EmbedWidgetInner params={params} searchParams={searchParams} />
    </Suspense>
  );
}
