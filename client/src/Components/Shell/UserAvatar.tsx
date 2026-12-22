import { cn } from "@/Lib/Utils";

interface UserAvatarProps {
  name: string;
  image?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-7 text-[13px]",
  md: "size-8 text-[13px]",
  lg: "size-12 text-[16px]",
  xl: "size-24 text-[28px]",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function UserAvatar({ name, image, size = "md", className }: UserAvatarProps) {
  if (image) {
    return (
      <img
        src={image}
        alt={name || "Profile picture"}
        className={cn(
          "shrink-0 rounded-full border border-border object-cover bg-secondary",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      aria-label={name || "Profile initials"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-semibold text-foreground select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
