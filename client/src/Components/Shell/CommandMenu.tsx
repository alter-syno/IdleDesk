"use client";

import { Bell, Code2, LayoutDashboard, Moon, Plus, Search, Settings, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/Components/Ui/Input";

interface CommandItem {
  id: string;
  label: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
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
        id: "dashboard",
        label: "Go to Dashboard",
        keywords: "home limits agents countdown",
        icon: LayoutDashboard,
        action: () => router.push("/dashboard"),
      },
      {
        id: "add-agent",
        label: "Add Agent",
        keywords: "new create claude cursor codex",
        icon: Plus,
        action: () => router.push("/agents/new"),
      },
      {
        id: "notifications",
        label: "Notifications",
        keywords: "alerts unread messages",
        icon: Bell,
        action: () => router.push("/notifications"),
      },
      {
        id: "embeds",
        label: "Embeds & Widgets",
        keywords: "iframe scriptable android pwa token",
        icon: Code2,
        action: () => router.push("/embeds"),
      },
      {
        id: "settings",
        label: "Settings",
        keywords: "profile password timezone email delete",
        icon: Settings,
        action: () => router.push("/settings"),
      },
      {
        id: "theme",
        label: resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        keywords: "theme appearance color",
        icon: resolvedTheme === "dark" ? Sun : Moon,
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
    item.action();
  }

  return (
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
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-lg border border-border bg-card shadow-lg"
          >
            <div className="flex items-center border-b border-border px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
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
                className="border-0 focus-visible:ring-0"
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  No matching commands.
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => runItem(item)}
                      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        active
                          ? "bg-accent text-accent-foreground"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
