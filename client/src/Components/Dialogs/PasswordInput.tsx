"use client";

import { AlertTriangle } from "lucide-react";
import { useState, type ComponentProps, type KeyboardEvent } from "react";
import { AnimatedIcon } from "@/Components/Motion/AnimatedIcon";
import { Input } from "@/Components/Ui/Input";
import { cn } from "@/Lib/Utils";

export function PasswordInput({
  className,
  showCapsLockWarning = true,
  onKeyDown,
  onKeyUp,
  ...props
}: ComponentProps<"input"> & { showCapsLockWarning?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  function checkCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    if (typeof event.getModifierState === "function") {
      setCapsLock(event.getModifierState("CapsLock"));
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          type={visible ? "text" : "password"}
          className={cn("pr-10", className)}
          onKeyDown={(event) => {
            checkCapsLock(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            checkCapsLock(event);
            onKeyUp?.(event);
          }}
          onBlur={() => setCapsLock(false)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-[6px] p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <AnimatedIcon kind="eye" open={visible} className="size-4" />
        </button>
      </div>
      {showCapsLockWarning && capsLock && (
        <p className="flex items-center gap-1.5 text-[12px] text-soon" role="status">
          <AlertTriangle className="size-3.5 shrink-0" />
          Caps Lock is on
        </p>
      )}
    </div>
  );
}
