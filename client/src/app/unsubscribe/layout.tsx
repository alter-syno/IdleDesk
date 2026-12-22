import type { Metadata } from "next";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Unsubscribe",
    description: "Manage email alert preferences for IdleDesk.",
    path: "/unsubscribe",
    noindex: true,
  });
}

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
