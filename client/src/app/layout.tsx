import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { AppProviders } from "@/Components/Providers/AppProviders";
import { getPublicEnv } from "@/Lib/Config/Public";
import "./globals.css";

const schibstedGrotesk = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export function generateMetadata(): Metadata {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  return {
    title: {
      default: NEXT_PUBLIC_APP_NAME,
      template: `%s | ${NEXT_PUBLIC_APP_NAME}`,
    },
    description: "Track AI coding agent limit resets and receive alerts.",
    icons: {
      icon: "/Brand/IdleDeskAppIcon.svg",
      apple: "/Brand/IdleDeskAppIcon512.png",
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
