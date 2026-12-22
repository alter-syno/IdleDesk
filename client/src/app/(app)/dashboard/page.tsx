import type { Metadata } from "next";
import { DashboardView } from "@/Components/Limits/DashboardView";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Dashboard",
    description: "Live AI coding agent cooldowns, reset rail, and active limit timers.",
    path: "/dashboard",
    noindex: true,
  });
}

export default function DashboardPage() {
  return <DashboardView />;
}
