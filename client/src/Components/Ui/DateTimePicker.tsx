"use client";

import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/Components/Ui/Button";
import { POPOVER_VARIANTS } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const VIEWPORT_PADDING = 12;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseValue(value: string, includeTime: boolean): Date | null {
  if (!value) return null;
  const parsed = includeTime ? new Date(value) : new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

interface BasePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  clearable?: boolean;
  className?: string;
}

function CalendarTimePopover({
  id,
  value,
  onChange,
  includeTime,
  placeholder,
  clearable = false,
  className,
}: BasePickerProps & { includeTime: boolean }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const parsed = useMemo(() => parseValue(value, includeTime), [value, includeTime]);
  const [viewMonth, setViewMonth] = useState<Date>(() => parsed ?? new Date());

  const hour = parsed ? parsed.getHours() : 12;
  const minute = parsed ? parsed.getMinutes() : 0;
  const isPm = hour >= 12;
  const hour12 = hour % 12 || 12;

  function to24Hour(h12: number, pm: boolean): number {
    const clamped = Math.max(1, Math.min(12, h12));
    if (pm) return clamped === 12 ? 12 : clamped + 12;
    return clamped === 12 ? 0 : clamped;
  }

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popWidth = popover?.offsetWidth ?? 300;
    const popHeight = popover?.offsetHeight ?? (includeTime ? 340 : 290);

    let left = rect.left;
    if (left + popWidth > window.innerWidth - VIEWPORT_PADDING) {
      left = window.innerWidth - VIEWPORT_PADDING - popWidth;
    }
    left = Math.max(VIEWPORT_PADDING, left);

    let top = rect.bottom + 6;
    if (
      top + popHeight > window.innerHeight - VIEWPORT_PADDING &&
      rect.top - popHeight - 6 > VIEWPORT_PADDING
    ) {
      top = rect.top - popHeight - 6;
    }

    setCoords({ top, left });
  }, [includeTime]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition, viewMonth]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(updatePosition);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResizeOrScroll = () => updatePosition();

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open, updatePosition]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateStr: string }> = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: null, dateStr: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ day: d, dateStr: formatDateYmd(dt) });
    }
    return cells;
  }, [viewMonth]);

  const selectedDateStr = parsed ? formatDateYmd(parsed) : "";
  const todayStr = formatDateYmd(new Date());

  function commitDateTime(dateStr: string, h: number, m: number) {
    if (!includeTime) {
      onChange(dateStr);
      setOpen(false);
      return;
    }
    onChange(`${dateStr}T${pad2(h)}:${pad2(m)}`);
  }

  const displayLabel = useMemo(() => {
    if (!parsed) return placeholder ?? (includeTime ? "Pick date & time..." : "Pick date...");
    if (!includeTime) {
      return parsed.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    return parsed.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }, [parsed, includeTime, placeholder]);

  return (
    <div className={cn("relative", className)}>
      <div className="flex items-center gap-1.5">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-expanded={open}
          onClick={() => {
            if (!open && parsed) setViewMonth(parsed);
            setOpen((prev) => !prev);
          }}
          className="flex h-9 w-full items-center justify-between gap-2 rounded-[8px] border border-input bg-background px-3 py-1 text-left text-[14px] transition-colors outline-none hover:bg-secondary/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
        >
          <span className={cn("truncate", parsed ? "text-foreground" : "text-muted-foreground")}>
            {displayLabel}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        </button>

        {clearable && value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear date"
            onClick={() => onChange("")}
          >
            <X className="size-3.5" />
          </Button>
        ) : null}
      </div>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  ref={popoverRef}
                  variants={POPOVER_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  style={{
                    position: "fixed",
                    top: coords?.top ?? -9999,
                    left: coords?.left ?? -9999,
                    visibility: coords ? "visible" : "hidden",
                  }}
                  className="z-50 w-[min(300px,calc(100vw-24px))] rounded-[16px] border border-border bg-popover p-3 text-popover-foreground shadow-lg"
                >
                  <div className="flex items-center justify-between pb-2">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                      }
                      className="inline-flex size-7 items-center justify-center rounded-[8px] border border-border hover:bg-secondary"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <span className="text-[13px] font-semibold">
                      {viewMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                    </span>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                      }
                      className="inline-flex size-7 items-center justify-center rounded-[8px] border border-border hover:bg-secondary"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-medium text-muted-foreground">
                    {WEEKDAYS.map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((cell) => {
                      if (cell.day === null) {
                        return <span key={cell.dateStr} className="size-8" />;
                      }
                      const selected = cell.dateStr === selectedDateStr;
                      const isToday = cell.dateStr === todayStr;
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => commitDateTime(cell.dateStr, hour, minute)}
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-[8px] text-[13px] tabular-nums transition-colors",
                            selected
                              ? "bg-primary font-semibold text-primary-foreground"
                              : isToday
                                ? "border border-primary/50 bg-accent/40 text-foreground hover:bg-secondary"
                                : "text-foreground hover:bg-secondary"
                          )}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>

                  {includeTime ? (
                    <div className="mt-3 space-y-2 border-t border-border pt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                          <Clock className="size-3.5" />
                          Time
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={12}
                            aria-label="Hour"
                            value={pad2(hour12)}
                            onChange={(e) => {
                              const nextH12 = Math.max(
                                1,
                                Math.min(12, Number.parseInt(e.target.value || "12", 10) || 12)
                              );
                              commitDateTime(
                                selectedDateStr || todayStr,
                                to24Hour(nextH12, isPm),
                                minute
                              );
                            }}
                            className="h-8 w-12 rounded-[8px] border border-input bg-background px-1.5 text-center text-[13px] tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
                          />
                          <span className="text-[13px] font-semibold text-muted-foreground">:</span>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            aria-label="Minute"
                            value={pad2(minute)}
                            onChange={(e) => {
                              const nextM = Math.max(
                                0,
                                Math.min(59, Number.parseInt(e.target.value || "0", 10) || 0)
                              );
                              commitDateTime(selectedDateStr || todayStr, hour, nextM);
                            }}
                            className="h-8 w-12 rounded-[8px] border border-input bg-background px-1.5 text-center text-[13px] tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
                          />
                          <div className="inline-flex rounded-[8px] border border-border bg-secondary p-0.5">
                            {(["AM", "PM"] as const).map((period) => {
                              const active = period === (isPm ? "PM" : "AM");
                              return (
                                <button
                                  key={period}
                                  type="button"
                                  onClick={() =>
                                    commitDateTime(
                                      selectedDateStr || todayStr,
                                      to24Hour(hour12, period === "PM"),
                                      minute
                                    )
                                  }
                                  className={cn(
                                    "rounded-[6px] px-2 py-1 text-[11px] font-semibold transition-colors",
                                    active
                                      ? "bg-primary text-primary-foreground"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {period}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button type="button" size="xs" onClick={() => setOpen(false)}>
                          Done
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </div>
  );
}

export function DatePicker(props: BasePickerProps) {
  return <CalendarTimePopover {...props} includeTime={false} />;
}

export function DateTimePicker(props: BasePickerProps) {
  return <CalendarTimePopover {...props} includeTime={true} />;
}
