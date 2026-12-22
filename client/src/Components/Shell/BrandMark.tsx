import { getPublicEnv } from "@/Lib/Config/Public";
import { cn } from "@/Lib/Utils";

interface BrandMarkProps {
  className?: string;
  showName?: boolean;
}

export function BrandMark({ className, showName = true }: BrandMarkProps) {
  const { NEXT_PUBLIC_APP_NAME } = getPublicEnv();
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <img
        src="/Brand/IdleDeskMark.svg"
        alt={NEXT_PUBLIC_APP_NAME}
        className="size-6 shrink-0 dark:hidden"
      />
      <img
        src="/Brand/IdleDeskAppIcon.svg"
        alt={NEXT_PUBLIC_APP_NAME}
        className="hidden size-6 shrink-0 dark:block"
      />
      {showName ? (
        <span className="text-sm font-semibold tracking-tight text-foreground">
          {NEXT_PUBLIC_APP_NAME}
        </span>
      ) : null}
    </span>
  );
}
