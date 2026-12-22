import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/Lib/Config/Public";

export default function manifest(): MetadataRoute.Manifest {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  return {
    name: NEXT_PUBLIC_APP_NAME,
    short_name: NEXT_PUBLIC_APP_NAME,
    description:
      "Track 5-hour windows and weekly quotas for Claude Code, Cursor, Codex, and Antigravity.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/idledesk-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
