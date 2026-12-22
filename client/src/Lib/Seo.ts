import type { Metadata } from "next";
import { getPublicEnv } from "@/Lib/Config/Public";

export const OG_IMAGES = {
  home: "/og/og-home.png",
  signIn: "/og/og-sign-in.png",
  claudeCodeLimits: "/og/og-claude-code-limits.png",
  cursorLimits: "/og/og-cursor-limits.png",
  antigravityLimits: "/og/og-antigravity-limits.png",
  default: "/og/og-default.png",
} as const;

interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
  ogAlt?: string;
  noindex?: boolean;
  type?: "website" | "article";
}

export function buildPageMetadata({
  title,
  description,
  path,
  ogImage = OG_IMAGES.default,
  ogAlt,
  noindex = false,
  type = "website",
}: BuildMetadataInput): Metadata {
  const { NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const canonicalPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${NEXT_PUBLIC_SITE_URL}${canonicalPath === "/" ? "" : canonicalPath}`;
  const imageAlt = ogAlt ?? `${title} — ${NEXT_PUBLIC_APP_NAME}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    ...(noindex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: NEXT_PUBLIC_APP_NAME,
      type,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}
