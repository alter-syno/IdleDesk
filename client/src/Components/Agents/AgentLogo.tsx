import { cn } from "@/Lib/Utils";

interface AgentLogoProps {
  name: string;
  logoUrl: string | null;
  presetKey?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-6 text-[13px]",
  md: "size-8 text-[14px]",
  lg: "size-10 text-[16px]",
};

const IMG_SIZE_CLASSES = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
};

const PRESET_FILES: Record<string, string> = {
  "claude-code": "/agents/claude-code.svg",
  codex: "/agents/codex.svg",
  cursor: "/agents/cursor.svg",
  antigravity: "/agents/antigravity.svg",
};

function resolvePresetKey(name: string, presetKey?: string): string {
  if (presetKey && PRESET_FILES[presetKey.toLowerCase()]) {
    return presetKey.toLowerCase();
  }
  const lower = name.toLowerCase();
  if (lower.includes("claude")) return "claude-code";
  if (lower.includes("codex") || lower.includes("openai")) return "codex";
  if (lower.includes("cursor")) return "cursor";
  if (lower.includes("antigravity") || lower.includes("gemini")) return "antigravity";
  return "custom";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function AgentLogo({ name, logoUrl, presetKey, size = "md", className }: AgentLogoProps) {
  const key = resolvePresetKey(name, presetKey);
  const presetSrc = PRESET_FILES[key];
  const hasCustomUpload =
    Boolean(logoUrl) && !logoUrl?.startsWith("/agents/") && !logoUrl?.startsWith("/Icons/");

  if (hasCustomUpload && logoUrl && key === "custom") {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={cn(
          "shrink-0 rounded-[8px] border border-border object-cover bg-background",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  if (presetSrc) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-[8px] border border-border bg-secondary",
          SIZE_CLASSES[size],
          className
        )}
      >
        <img
          src={presetSrc}
          alt={name}
          className={cn(
            "object-contain",
            key !== "claude-code" && "dark:invert",
            IMG_SIZE_CLASSES[size]
          )}
        />
      </span>
    );
  }

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={cn(
          "shrink-0 rounded-[8px] border border-border object-cover bg-background",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[8px] border border-border bg-secondary font-semibold text-foreground",
        SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
