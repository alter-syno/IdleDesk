import type { Metadata } from "next";
import { AgentWizard } from "@/Components/Agents/AgentWizard";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";

export const metadata: Metadata = {
  title: "Add agent",
};

export default function NewAgentPage() {
  return <AgentWizard mode="create" cloudinaryEnabled={isCloudinaryConfigured()} />;
}
