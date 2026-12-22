"use client";

import {
  Bell,
  Code2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CompleteProfileModal } from "@/Components/Dialogs/CompleteProfileModal";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { CommandMenu } from "@/Components/Shell/CommandMenu";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { Button } from "@/Components/Ui/Button";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch, subscribeColdStart } from "@/Lib/Api/BrowserFetch";
import { cn } from "@/Lib/Utils";
import type { NotificationsPage } from "@/Types/Contract";

interface AppShellProps {
  user: {
    name: string;
    username: string;
    email: string;
    image: string;
    profileCompleted: boolean;
  };
  cloudinaryEnabled: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    tip: "Live agent cooldowns and ready windows",
  },
  {
    href: "/agents/new",
    label: "Add agent",
    icon: Plus,
    tip: "Track a new AI coding assistant",
  },
  {
    href: "/notifications",
    label: "Notifications",
    icon: Bell,
    tip: "Recent reset, soon, and today alerts",
  },
  {
    href: "/embeds",
    label: "Embeds",
    icon: Code2,
    tip: "Notion iframe, iOS Scriptable, and PWA widgets",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    tip: "Profile, timezone, alert preferences, and security",
  },
];

export function AppShell({ user, cloudinaryEnabled, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [waking, setWaking] = useState(false);
  const seenNotifIds = useRef<Set<string>>(new Set());
  const initializedPolling = useRef(false);

  useEffect(() => {
    return subscribeColdStart(setWaking);
  }, []);

  useEffect(() => {
    let active = true;

    async function pollNotifications() {
      try {
        const res = await apiFetch("/api/notifications");
        if (!res.ok || !active) return;
        const data = (await res.json()) as NotificationsPage;
        const unread = data.items.filter((item) => !item.readAt);
        setUnreadCount(unread.length);

        if (!initializedPolling.current) {
          for (const item of data.items) {
            seenNotifIds.current.add(item.id);
          }
          initializedPolling.current = true;
          return;
        }

        for (const item of unread) {
          if (!seenNotifIds.current.has(item.id)) {
            seenNotifIds.current.add(item.id);
            toast(item.message);
          }
        }
      } catch {}
    }

    pollNotifications();
    const interval = setInterval(pollNotifications, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pathname]);

  async function handleConfirmSignOut() {
    setLoggingOut(true);
    await signOut({ callbackUrl: "/sign-in" });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-3">
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2 py-1.5">
          <Link
            href="/dashboard"
            className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark />
          </Link>
        </div>

        <nav aria-label="Primary navigation" className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Tooltip key={item.href} content={item.tip} side="right" className="w-full">
                <Link
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#5BB8FF] px-1.5 py-0.5 text-[11px] font-semibold text-black">
                      {unreadCount}
                    </span>
                  ) : null}
                </Link>
              </Tooltip>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-sidebar-border pt-3">
        <Link
          href="/settings"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-sidebar-accent/60"
        >
          <img
            src={user.image}
            alt={user.name}
            className="size-8 shrink-0 rounded-full border border-border object-cover bg-muted"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </Link>
        <Tooltip content="Sign out of your current session" side="right" className="w-full">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-foreground"
            onClick={() => setLogoutConfirmOpen(true)}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </Tooltip>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      <AnimatePresence>
        {drawerOpen ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.2 }}
              className="relative z-10 h-full w-64 border-r border-sidebar-border bg-sidebar"
            >
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setDrawerOpen(false)}
                className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
              {sidebarContent}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              aria-label="Open navigation"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu className="size-4" />
            </Button>
            <Tooltip content="Quick jump to pages and actions (Ctrl+K)" side="bottom">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="h-8 gap-2 text-muted-foreground"
              >
                <Search className="size-3.5" />
                <span className="hidden sm:inline">Search commands...</span>
                <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                  Ctrl+K
                </kbd>
              </Button>
            </Tooltip>
          </div>

          <div className="flex items-center gap-2">
            {waking ? (
              <Tooltip
                content="Free-tier backend is waking up; first request may take up to 70s."
                side="bottom"
              >
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2 py-1 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  Waking the server...
                </span>
              </Tooltip>
            ) : null}
            <Tooltip content="View notifications" side="bottom">
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Bell className="size-4" />
                {unreadCount > 0 ? (
                  <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#5BB8FF]" />
                ) : null}
              </Link>
            </Tooltip>
            <ThemeSwitch />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign out?"
        description="You will need to sign in again to access your agent timers and settings."
        confirmLabel="Sign out"
        loading={loggingOut}
        onConfirm={handleConfirmSignOut}
        onOpenChange={setLogoutConfirmOpen}
      />

      {!user.profileCompleted ? (
        <CompleteProfileModal user={user} cloudinaryEnabled={cloudinaryEnabled} />
      ) : null}
    </div>
  );
}
