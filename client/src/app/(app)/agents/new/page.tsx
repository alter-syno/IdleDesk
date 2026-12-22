import type { Metadata } from "next";
import { AgentWizard } from "@/Components/Agents/AgentWizard";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Add agent",
    description: "Add a new AI coding agent and configure its limit reset timers.",
    path: "/agents/new",
    noindex: true,
  });
}

export default function NewAgentPage() {
  return <AgentWizard mode="create" cloudinaryEnabled={isCloudinaryConfigured()} />;
}
