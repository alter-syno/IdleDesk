"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AnimatedIcon, type AnimatedIconKind } from "@/Components/Motion/AnimatedIcon";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { Input } from "@/Components/Ui/Input";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import type { Agent, Limit, Widget } from "@/Types/Contract";

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  keywords: string;
  icon: AnimatedIconKind;
  action: () => void | Promise<void>;
}

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [pendingStart, setPendingStart] = useState<{ agent: Agent; limit: Limit } | null>(null);
  const [startingLimit, setStartingLimit] = useState(false);

  async function handleConfirmStart() {
    if (!pendingStart || startingLimit) return;
    setStartingLimit(true);
    try {
      const startRes = await apiFetch(
        `/api/agents/${encodeURIComponent(pendingStart.agent.id)}/limits/${encodeURIComponent(
          pendingStart.limit.id
        )}/start`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      if (!startRes.ok) throw new Error("Could not start window");
      toast.success(`Started ${pendingStart.agent.name} (${pendingStart.limit.scope})`);
      setPendingStart(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark limit hit");
    } finally {
      setStartingLimit(false);
    }
  }

  function closeMenu() {
    setQuery("");
    setActiveIndex(0);
    onOpenChange(false);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) {
          setQuery("");
          setActiveIndex(0);
          onOpenChange(false);
        } else {
          onOpenChange(true);
        }
      } else if (event.key === "Escape" && open) {
        setQuery("");
        setActiveIndex(0);
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "add-timer",
        label: "Add timer / agent",
        hint: "N",
        keywords: "new create claude cursor codex antigravity timer",
        icon: "plus",
        action: () => router.push("/agents/new"),
      },
      {
        id: "mark-limit-hit",
        label: "Mark limit hit (start ready 5-hour window)",
        keywords: "start cooldown hit limit five hour",
        icon: "flame",
        action: async () => {
          try {
            const res = await apiFetch("/api/agents");
            if (!res.ok) throw new Error("Could not load agents");
            const agents = (await res.json()) as Agent[];
            for (const agent of agents) {
              const readyFiveHour = agent.limits.find(
                (l) => l.type === "FIVE_HOUR" && (l.status === "READY" || !l.nextResetAt)
              );
              if (readyFiveHour) {
                setPendingStart({ agent, limit: readyFiveHour });
                return;
              }
            }
            toast.info("No idle 5-hour window found. Add or open an agent.");
            router.push("/dashboard");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to mark limit hit");
          }
        },
      },
      {
        id: "copy-embed-code",
        label: "Copy embed code",
        keywords: "iframe widget html notion token",
        icon: "copy",
        action: async () => {
          try {
            const res = await apiFetch("/api/widgets");
            if (!res.ok) throw new Error("Could not load widgets");
            const widgets = (await res.json()) as Widget[];
            const origin = window.location.origin;
            const snippet = `<iframe src="${origin}/embed/YOUR_WIDGET_TOKEN?theme=light&size=standard" width="340" height="240" style="border:0;border-radius:12px;"></iframe>`;
            await navigator.clipboard.writeText(snippet);
            toast.success(
              widgets.length > 0
                ? "Iframe snippet copied (replace YOUR_WIDGET_TOKEN with your saved token)"
                : "Iframe snippet copied — create a token on Embeds"
            );
            router.push("/embeds");
          } catch {
            router.push("/embeds");
          }
        },
      },
      {
        id: "dashboard",
        label: "Go to Dashboard",
        keywords: "home limits agents countdown reset rail",
        icon: "dashboard",
        action: () => router.push("/dashboard"),
      },
      {
        id: "notifications",
        label: "Notifications",
        keywords: "alerts unread messages",
        icon: "bell",
        action: () => router.push("/notifications"),
      },
      {
        id: "embeds",
        label: "Embeds & Widgets",
        keywords: "iframe scriptable android pwa token",
        icon: "code",
        action: () => router.push("/embeds"),
      },
      {
        id: "settings",
        label: "Open settings",
        keywords: "profile password timezone email delete",
        icon: "settings",
        action: () => router.push("/settings"),
      },
      {
        id: "theme",
        label: resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        keywords: "theme appearance color",
        icon: resolvedTheme === "dark" ? "sun" : "moon",
        action: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
    ],
    [router, resolvedTheme, setTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  function runItem(item: CommandItem | undefined) {
    if (!item) return;
    closeMenu();
    void item.action();
  }

  return (
    <>
      <AnimatePresence>
        {open ? (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={closeMenu}
              className="fixed inset-0 bg-black/50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-[20px] border border-border bg-card shadow-lg"
            >
              <div className="flex items-center border-b border-border px-3">
                <AnimatedIcon
                  kind="search"
                  active={open}
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveIndex((prev) =>
                        filtered.length === 0 ? 0 : (prev + 1) % filtered.length
                      );
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveIndex((prev) =>
                        filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
                      );
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      runItem(filtered[activeIndex]);
                    }
                  }}
                  placeholder="Type a command or page..."
                  autoFocus
                  className="border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
                />
              </div>
              <div className="max-h-72 overflow-y-auto p-1.5">
                {filtered.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[14px] text-muted-foreground">
                    No matching commands.
                  </p>
                ) : (
                  filtered.map((item, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => runItem(item)}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-[12px] px-3 py-2 text-left text-[14px] transition-colors ${
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-foreground hover:bg-secondary"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <AnimatedIcon
                            kind={item.icon}
                            active={active}
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <span>{item.label}</span>
                        </span>
                        {item.hint ? (
                          <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[13px] text-muted-foreground">
                            {item.hint}
                          </kbd>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingStart)}
        title="Start 5-hour window?"
        description={
          pendingStart
            ? `Start the ${pendingStart.limit.scope} cooldown timer for ${pendingStart.agent.name} now? This countdown cannot be undone once started.`
            : ""
        }
        confirmLabel="Yes, start window"
        loading={startingLimit}
        onConfirm={handleConfirmStart}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !startingLimit) setPendingStart(null);
        }}
      />
    </>
  );
}
