import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/Lib/Config/Public";

export default function sitemap(): MetadataRoute.Sitemap {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const lastModified = new Date("2026-12-23T00:00:00.000Z");

  return [
    {
      url: NEXT_PUBLIC_SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${NEXT_PUBLIC_SITE_URL}/guides/claude-code-limits`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${NEXT_PUBLIC_SITE_URL}/guides/cursor-limits`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${NEXT_PUBLIC_SITE_URL}/guides/antigravity-limits`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
