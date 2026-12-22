import type { Metadata } from "next";
import { Suspense } from "react";
import { AgentDetailView } from "@/Components/Agents/AgentDetailView";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Agent details",
    description: "Inspect and update agent limit reset windows and alerts.",
    path: "/dashboard",
    noindex: true,
  });
}

export default async function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-muted/40" />}>
      <AgentDetailView agentId={id} />
    </Suspense>
  );
}
