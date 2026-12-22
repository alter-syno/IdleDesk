import type { Metadata } from "next";
import { EmbedsView } from "@/Components/Embeds/EmbedsView";
import { hasPasswordAuth, requireSessionUser } from "@/Lib/Auth/Session";
import { getEnv } from "@/Lib/Config/Env";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Embeds",
    description: "Create read-only widget tokens and configure live embeddable countdowns.",
    path: "/embeds",
    noindex: true,
  });
}

export default async function EmbedsPage() {
  const user = await requireSessionUser();
  const hasPassword = await hasPasswordAuth(user.id);
  const env = getEnv();

  return <EmbedsView appUrl={env.APP_URL} appName={env.APP_NAME} hasPassword={hasPassword} />;
}
