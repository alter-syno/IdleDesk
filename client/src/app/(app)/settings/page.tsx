import type { Metadata } from "next";
import { SettingsView } from "@/Components/Settings/SettingsView";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return <SettingsView cloudinaryEnabled={isCloudinaryConfigured()} />;
}
