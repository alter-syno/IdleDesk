"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { Button } from "@/Components/Ui/Button";
import { DIALOG_CONTENT_VARIANTS, DIALOG_OVERLAY_VARIANTS } from "@/Lib/Motion";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onOpenChange,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onOpenChange]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
        >
          <motion.div
            variants={DIALOG_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => {
              if (!loading) onOpenChange(false);
            }}
            className="fixed inset-0 bg-black/50"
          />
          <motion.div
            variants={DIALOG_CONTENT_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-lg"
          >
            <h2 id="confirm-dialog-title" className="text-base font-semibold text-card-foreground">
              {title}
            </h2>
            <p id="confirm-dialog-desc" className="mt-1.5 text-sm text-muted-foreground">
              {description}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => onOpenChange(false)}
              >
                {cancelLabel}
              </Button>
              <Button
                type="button"
                variant={destructive ? "destructive" : "default"}
                disabled={loading}
                onClick={onConfirm}
              >
                {loading ? "Working..." : confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
