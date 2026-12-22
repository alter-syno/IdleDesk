import type { Metadata } from "next";
import { NotificationsView } from "@/Components/Notifications/NotificationsView";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Notifications",
    description: "View in-app reset, soon, and today limit alerts.",
    path: "/notifications",
    noindex: true,
  });
}

export default function NotificationsPage() {
  return <NotificationsView />;
}
