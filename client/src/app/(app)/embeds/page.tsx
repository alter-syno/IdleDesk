import type { Metadata } from "next";
import { EmbedsView } from "@/Components/Embeds/EmbedsView";
import { hasPasswordAuth, requireSessionUser } from "@/Lib/Auth/Session";
import { getEnv } from "@/Lib/Config/Env";

export const metadata: Metadata = {
  title: "Embeds",
};

export default async function EmbedsPage() {
  const user = await requireSessionUser();
  const hasPassword = await hasPasswordAuth(user.id);
  const env = getEnv();

  return <EmbedsView appUrl={env.APP_URL} appName={env.APP_NAME} hasPassword={hasPassword} />;
}
