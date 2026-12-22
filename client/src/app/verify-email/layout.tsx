import type { Metadata } from "next";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Verify email",
    description: "Verify your email address to sign in to IdleDesk.",
    path: "/verify-email",
    noindex: true,
  });
}

export default function VerifyEmailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
