import type { Metadata } from "next";
import { buildPageMetadata } from "@/Lib/Seo";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "Forgot password",
    description: "Request a password reset link for your IdleDesk account.",
    path: "/forgot-password",
    noindex: true,
  });
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
