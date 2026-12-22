"use client";

import {
  Bell,
  Code2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CompleteProfileModal } from "@/Components/Dialogs/CompleteProfileModal";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { PageTransition, SlidingIndicator } from "@/Components/Motion/MotionPrimitives";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { CommandMenu } from "@/Components/Shell/CommandMenu";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { UserAvatar } from "@/Components/Shell/UserAvatar";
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
    tip: "Live agent cooldowns and reset rail",
  },
  {
    href: "/agents/new",
    label: "Add timer",
    icon: Plus,
    tip: "Add a new agent or timer (Shortcut: N)",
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
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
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
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        router.push("/agents/new");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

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

  function renderSidebar(isCollapsed: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex h-full flex-col justify-between p-2.5">
        <div className="space-y-3">
          <div
            className={cn(
              "flex items-center px-1.5 py-1",
              isCollapsed ? "justify-center" : "justify-between"
            )}
          >
            <Link
              href="/dashboard"
              className="rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isCollapsed ? (
                <img src="/Brand/IdleDeskMark.svg" alt="Workspace" className="size-6 dark:hidden" />
              ) : (
                <BrandMark />
              )}
              {isCollapsed ? (
                <img
                  src="/Brand/IdleDeskAppIcon.svg"
                  alt="Workspace"
                  className="hidden size-6 dark:block"
                />
              ) : null}
            </Link>

            {!isMobileDrawer && !isCollapsed ? (
              <Tooltip content="Collapse sidebar" side="right">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Collapse sidebar"
                  onClick={() => setCollapsed(true)}
                >
                  <PanelLeftClose className="size-4" />
                </Button>
              </Tooltip>
            ) : null}
          </div>

          {!isMobileDrawer && isCollapsed ? (
            <div className="flex justify-center">
              <Tooltip content="Expand sidebar" side="right">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Expand sidebar"
                  onClick={() => setCollapsed(false)}
                >
                  <PanelLeftOpen className="size-4" />
                </Button>
              </Tooltip>
            </div>
          ) : null}

          <nav aria-label="Primary navigation" className="space-y-1">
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
                    aria-label={item.label}
                    className={cn(
                      "relative flex w-full items-center rounded-[12px] py-2 text-[14px] transition-colors",
                      isCollapsed ? "justify-center px-2" : "justify-between px-2.5",
                      active
                        ? "font-medium text-sidebar-accent-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
                    )}
                  >
                    {active ? (
                      <SlidingIndicator
                        layoutId={isMobileDrawer ? "mobile-nav-pill" : "sidebar-nav-pill"}
                        className="bg-sidebar-accent border border-border"
                      />
                    ) : null}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0" />
                      {!isCollapsed ? <span>{item.label}</span> : null}
                    </span>
                    {item.href === "/notifications" && unreadCount > 0 ? (
                      isCollapsed ? (
                        <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
                      ) : (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[13px] font-semibold text-primary-foreground">
                          {unreadCount}
                        </span>
                      )
                    ) : null}
                  </Link>
                </Tooltip>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-sidebar-border pt-2.5">
          <Tooltip
            content={isCollapsed ? `${user.name} (${user.email})` : "Open profile settings"}
            side="right"
            className="w-full"
          >
            <Link
              href="/settings"
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex w-full items-center rounded-[12px] py-1.5 transition-colors hover:bg-sidebar-accent/70",
                isCollapsed ? "justify-center px-1" : "gap-2.5 px-2"
              )}
            >
              <UserAvatar name={user.name} image={user.image} size="md" />
              {!isCollapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-foreground">{user.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">{user.email}</p>
                </div>
              ) : null}
            </Link>
          </Tooltip>
          <Tooltip content="Sign out of your current session" side="right" className="w-full">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Sign out"
              className={cn(
                "w-full text-muted-foreground hover:text-foreground",
                isCollapsed ? "justify-center px-2" : "justify-start"
              )}
              onClick={() => setLogoutConfirmOpen(true)}
            >
              <LogOut className="size-4 shrink-0" />
              {!isCollapsed ? <span>Sign out</span> : null}
            </Button>
          </Tooltip>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-150 md:block",
          collapsed ? "w-16" : "w-56"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(collapsed, false)}</div>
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
                className="absolute top-3 right-3 rounded-[8px] p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
              {renderSidebar(false, true)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border bg-background px-4">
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
            <Tooltip content="Quick jump to commands and actions (Ctrl+K)" side="bottom">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="h-8 gap-2 text-muted-foreground"
              >
                <Search className="size-3.5" />
                <span className="hidden sm:inline">Search commands...</span>
                <kbd className="hidden rounded border border-border bg-secondary px-1.5 py-0.5 text-[13px] sm:inline">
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
                <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-border bg-secondary px-2.5 py-1 text-[13px] text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  Waking the server
                </span>
              </Tooltip>
            ) : null}
            <Tooltip content="View notifications" side="bottom">
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative inline-flex size-8 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Bell className="size-4" />
                {unreadCount > 0 ? (
                  <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
                ) : null}
              </Link>
            </Tooltip>
            <ThemeSwitch />
            <Tooltip content="Account settings" side="bottom">
              <Link
                href="/settings"
                aria-label="Profile settings"
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar name={user.name} image={user.image} size="sm" />
              </Link>
            </Tooltip>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
          <PageTransition routeKey={pathname}>{children}</PageTransition>
        </main>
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
