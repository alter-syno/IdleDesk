import type { Metadata } from "next";
import { AgentWizard } from "@/Components/Agents/AgentWizard";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";

export const metadata: Metadata = {
  title: "Edit agent",
};

export default async function EditAgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentWizard mode="edit" agentId={id} cloudinaryEnabled={isCloudinaryConfigured()} />;
}
