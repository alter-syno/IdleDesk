import { Bot, Code2, Cpu, Sparkles, Terminal } from "lucide-react";
import { cn } from "@/Lib/Utils";

interface AgentLogoProps {
  name: string;
  logoUrl: string | null;
  presetKey?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-6 text-xs",
  md: "size-8 text-sm",
  lg: "size-10 text-base",
};

const ICON_SIZE_CLASSES = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
};

function inferPresetKey(name: string, presetKey?: string): string {
  if (presetKey) return presetKey.toLowerCase();
  const lower = name.toLowerCase();
  if (lower.includes("claude")) return "claude-code";
  if (lower.includes("codex") || lower.includes("openai")) return "codex";
  if (lower.includes("cursor")) return "cursor";
  if (lower.includes("antigravity") || lower.includes("gemini")) return "antigravity";
  return "custom";
}

export function AgentLogo({ name, logoUrl, presetKey, size = "md", className }: AgentLogoProps) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={cn(
          "shrink-0 rounded-md border border-border object-cover bg-background",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  const key = inferPresetKey(name, presetKey);
  const iconSize = ICON_SIZE_CLASSES[size];

  if (key === "claude-code") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Sparkles className={iconSize} />
      </span>
    );
  }

  if (key === "codex") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Terminal className={iconSize} />
      </span>
    );
  }

  if (key === "cursor") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Code2 className={iconSize} />
      </span>
    );
  }

  if (key === "antigravity") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-[#5BB8FF]/40 bg-[#5BB8FF]/15 text-[#0B66B2] dark:text-[#5BB8FF]",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Cpu className={iconSize} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-semibold text-secondary-foreground",
        SIZE_CLASSES[size],
        className
      )}
    >
      {name.trim() ? name.trim().charAt(0).toUpperCase() : <Bot className={iconSize} />}
    </span>
  );
}
