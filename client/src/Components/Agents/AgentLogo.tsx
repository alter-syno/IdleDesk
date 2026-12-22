import { cn } from "@/Lib/Utils";

interface AgentLogoProps {
  name: string;
  logoUrl: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-6 text-xs",
  md: "size-8 text-sm",
  lg: "size-10 text-base",
};

export function AgentLogo({ name, logoUrl, size = "md", className }: AgentLogoProps) {
  const initial = (name.trim().charAt(0) || "A").toUpperCase();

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

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-semibold text-secondary-foreground",
        SIZE_CLASSES[size],
        className
      )}
    >
      {initial}
    </span>
  );
}
