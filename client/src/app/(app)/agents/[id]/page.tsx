import type { Metadata } from "next";
import { Suspense } from "react";
import { AgentDetailView } from "@/Components/Agents/AgentDetailView";

export const metadata: Metadata = {
  title: "Agent details",
};

export default async function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-muted/40" />}>
      <AgentDetailView agentId={id} />
    </Suspense>
  );
}
