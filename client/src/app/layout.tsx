import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/Components/Providers/AppProviders";
import { getPublicEnv } from "@/Lib/Config/Public";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
