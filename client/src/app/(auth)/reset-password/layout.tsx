import type { Metadata } from "next";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Reset password",
    description: "Choose a new password for your IdleDesk account.",
    path: "/reset-password",
    noindex: true,
  });
}

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
