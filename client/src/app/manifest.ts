import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/Lib/Config/Public";

export default function manifest(): MetadataRoute.Manifest {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  return {
    name: NEXT_PUBLIC_APP_NAME,
    short_name: NEXT_PUBLIC_APP_NAME,
    description: "Track AI coding agent limit resets and receive alerts.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: "/Brand/IdleDeskAppIcon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/Brand/IdleDeskAppIcon512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
