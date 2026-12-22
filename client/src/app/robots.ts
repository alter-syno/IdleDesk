import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/Lib/Config/Public";

export default function robots(): MetadataRoute.Robots {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
