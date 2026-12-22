import { cn } from "@/Lib/Utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[8px] bg-muted", className)} />;
}
