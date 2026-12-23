import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { AppProviders } from "@/Components/Providers/AppProviders";
import { getPublicEnv } from "@/Lib/Config/Public";
import { OG_IMAGES } from "@/Lib/Seo";
import "./globals.css";

const schibstedGrotesk = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export function generateMetadata(): Metadata {
  const { NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const defaultTitle = `${NEXT_PUBLIC_APP_NAME} — AI Agent Limit Time Scheduler & Reset Alarm`;
  const defaultDescription =
    "Set a reset alarm for your AI coding agent limits. Schedule 5-hour, weekly, and monthly cooldown timers with email and in-app notifications.";

  return {
    metadataBase: new URL(NEXT_PUBLIC_SITE_URL),
    applicationName: NEXT_PUBLIC_APP_NAME,
    title: {
      default: defaultTitle,
      template: `%s | ${NEXT_PUBLIC_APP_NAME}`,
    },
    description: defaultDescription,
    keywords: [
      "AI agent limit time scheduler",
      "AI coding limit reset alarm",
      "Claude Code limit timer",
      "Cursor quota reset tracker",
      "Antigravity limit countdown",
      "AI rate limit email alert",
    ],
    category: "Developer Tools",
    verification: {
      google: "n4IbAxGUI2dQJHsZ3ov6QvBI4ChZQ__1xzUOYbMtGuk",
    },
    icons: {
      icon: "/icon.png",
      apple: "/apple-icon.png",
    },
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      url: NEXT_PUBLIC_SITE_URL,
      siteName: NEXT_PUBLIC_APP_NAME,
      type: "website",
      images: [
        {
          url: OG_IMAGES.default,
          width: 1200,
          height: 630,
          alt: defaultTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
      images: [OG_IMAGES.default],
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${schibstedGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background font-sans text-foreground text-[14px]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
