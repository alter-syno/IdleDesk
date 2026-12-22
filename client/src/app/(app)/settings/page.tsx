import type { Metadata } from "next";
import { SettingsView } from "@/Components/Settings/SettingsView";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Settings",
    description: "Manage your profile, timezone, alert preferences, and security settings.",
    path: "/settings",
    noindex: true,
  });
}

export default function SettingsPage() {
  return <SettingsView cloudinaryEnabled={isCloudinaryConfigured()} />;
}
