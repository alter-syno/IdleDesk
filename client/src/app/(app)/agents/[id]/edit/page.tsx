import type { Metadata } from "next";
import { AgentWizard } from "@/Components/Agents/AgentWizard";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Edit agent",
    description: "Edit an AI coding agent plan and reset timers.",
    path: "/dashboard",
    noindex: true,
  });
}

export default async function EditAgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentWizard mode="edit" agentId={id} cloudinaryEnabled={isCloudinaryConfigured()} />;
}
