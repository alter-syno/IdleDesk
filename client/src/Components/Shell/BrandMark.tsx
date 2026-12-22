import Image from "next/image";
import { getPublicEnv } from "@/Lib/Config/Public";
import { cn } from "@/Lib/Utils";

interface BrandMarkProps {
  className?: string;
  showName?: boolean;
  priority?: boolean;
}

export function BrandMark({ className, showName = true, priority = false }: BrandMarkProps) {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <Image
        src="/brand/idledesk-icon.png"
        alt={NEXT_PUBLIC_APP_NAME}
        width={24}
        height={24}
        priority={priority}
        className="size-6 shrink-0 rounded-[6px]"
      />
      {showName ? (
        <span className="text-sm font-semibold tracking-tight text-foreground">
          {NEXT_PUBLIC_APP_NAME}
        </span>
      ) : null}
    </span>
  );
}
