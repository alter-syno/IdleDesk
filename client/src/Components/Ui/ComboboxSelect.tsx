"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { POPOVER_VARIANTS } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxSelectProps {
  id?: string;
  value: string;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  customOptionLabel?: string;
  onSelect: (value: string) => void;
  className?: string;
}

export function ComboboxSelect({
  id,
  value,
  options,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  customOptionLabel,
  onSelect,
  className,
}: ComboboxSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => searchRef.current?.focus());
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
    );
  }, [options, query]);

  const selectedLabel = useMemo(() => {
    const found = options.find((opt) => opt.value === value);
    if (found) return found.label;
    if (value === "__custom__" && customOptionLabel) return customOptionLabel;
    return placeholder;
  }, [options, value, customOptionLabel, placeholder]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery("");
        }}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-[8px] border border-input bg-background px-3 py-1 text-left text-[14px] text-foreground transition-colors outline-none hover:bg-secondary/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
            open ? "rotate-180" : ""
          )}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="listbox"
            variants={POPOVER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-[12px] border border-border bg-popover text-popover-foreground shadow-lg"
          >
            <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground outline-none"
              />
            </div>

            <div className="max-h-56 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <p className="px-2.5 py-3 text-center text-[13px] text-muted-foreground">
                  No matching options.
                </p>
              ) : (
                filtered.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onSelect(opt.value);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        selected
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-popover-foreground hover:bg-secondary"
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
                    </button>
                  );
                })
              )}

              {customOptionLabel ? (
                <>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === "__custom__"}
                    onClick={() => {
                      onSelect("__custom__");
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] transition-colors",
                      value === "__custom__"
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-primary hover:bg-secondary"
                    )}
                  >
                    <span>{customOptionLabel}</span>
                    {value === "__custom__" ? (
                      <Check className="size-3.5 shrink-0 text-primary" />
                    ) : null}
                  </button>
                </>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
