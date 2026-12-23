"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CompleteProfileModal } from "@/Components/Dialogs/CompleteProfileModal";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { AnimatedIcon, type AnimatedIconKind } from "@/Components/Motion/AnimatedIcon";
import { PageReveal, SlidingIndicator } from "@/Components/Motion/MotionPrimitives";
import { BrandMark } from "@/Components/Shell/BrandMark";
import { CommandMenu } from "@/Components/Shell/CommandMenu";
import { ThemeSwitch } from "@/Components/Shell/ThemeSwitch";
import { UserAvatar } from "@/Components/Shell/UserAvatar";
import { Button } from "@/Components/Ui/Button";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch, subscribeColdStart } from "@/Lib/Api/BrowserFetch";
import { POPOVER_VARIANTS } from "@/Lib/Motion";
import { cn } from "@/Lib/Utils";
import type { Notification, NotificationsPage } from "@/Types/Contract";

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

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  icon: AnimatedIconKind;
  tip: string;
}> = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: "dashboard",
    tip: "Live agent cooldowns and reset rail",
  },
  {
    href: "/agents/new",
    label: "Add timer",
    icon: "plus",
    tip: "Add a new agent or timer (Shortcut: N)",
  },
  {
    href: "/notifications",
    label: "Notifications",
    icon: "bell",
    tip: "Recent reset, soon, and today alerts",
  },
  {
    href: "/embeds",
    label: "Embeds",
    icon: "code",
    tip: "Notion iframe, iOS Scriptable, and PWA widgets",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: "settings",
    tip: "Profile, timezone, alert preferences, and security",
  },
];

export function AppShell({ user, cloudinaryEnabled, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: sessionData } = useSession();
  const [liveProfile, setLiveProfile] = useState<{
    name?: string;
    username?: string;
    image?: string;
  } | null>(null);
  const displayUser = {
    ...user,
    name: liveProfile?.name ?? sessionData?.user?.name ?? user.name,
    username:
      liveProfile?.username ??
      (sessionData?.user as { username?: string } | undefined)?.username ??
      user.username,
    image:
      liveProfile?.image !== undefined
        ? liveProfile.image
        : sessionData?.user?.image !== undefined
          ? (sessionData.user.image ?? "")
          : user.image,
  };
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState<Notification[]>([]);
  const [hasMoreNotifs, setHasMoreNotifs] = useState(false);
  const [clearNotifsOpen, setClearNotifsOpen] = useState(false);
  const [clearingNotifs, setClearingNotifs] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [waking, setWaking] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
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
        setNotifItems(data.items);
        setHasMoreNotifs(Boolean(data.nextCursor) || data.items.length > 5);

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
    const onCleared = () => {
      setNotifItems([]);
      setHasMoreNotifs(false);
      setUnreadCount(0);
    };
    const onReadAll = () => {
      const nowIso = new Date().toISOString();
      setNotifItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? nowIso })));
      setUnreadCount(0);
    };
    const onProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string; username?: string; image?: string }>)
        .detail;
      if (detail) {
        setLiveProfile(detail);
      }
    };
    window.addEventListener("idledesk:notifications-cleared", onCleared);
    window.addEventListener("idledesk:notifications-read-all", onReadAll);
    window.addEventListener("idledesk:notifications-updated", pollNotifications);
    window.addEventListener("idledesk:profile-updated", onProfileUpdated);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("idledesk:notifications-cleared", onCleared);
      window.removeEventListener("idledesk:notifications-read-all", onReadAll);
      window.removeEventListener("idledesk:notifications-updated", pollNotifications);
      window.removeEventListener("idledesk:profile-updated", onProfileUpdated);
    };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);

  async function handleMarkAllRead() {
    const nowIso = new Date().toISOString();
    setNotifItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? nowIso })));
    setUnreadCount(0);
    window.dispatchEvent(new CustomEvent("idledesk:notifications-read-all"));
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
    } catch {}
  }

  function handleBellToggle() {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening && unreadCount > 0) {
      void handleMarkAllRead();
    }
  }

  async function handleNotifItemClick(item: Notification) {
    setNotifOpen(false);
    if (!item.readAt) {
      try {
        await apiFetch(`/api/notifications/${encodeURIComponent(item.id)}/read`, {
          method: "POST",
        });
        setNotifItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {}
    }
    router.push("/notifications");
  }

  async function handleClearHeaderNotifications() {
    if (clearingNotifs) return;
    setClearingNotifs(true);
    try {
      const res = await apiFetch("/api/notifications", { method: "DELETE" });
      if (!res.ok) throw new Error("Could not clear notifications");
      setNotifItems([]);
      setHasMoreNotifs(false);
      setUnreadCount(0);
      setClearNotifsOpen(false);
      setNotifOpen(false);
      window.dispatchEvent(new CustomEvent("idledesk:notifications-cleared"));
      toast.success("Notifications cleared");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear notifications");
    } finally {
      setClearingNotifs(false);
    }
  }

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
                <Image
                  src="/brand/idledesk-icon.png"
                  alt="Workspace"
                  width={24}
                  height={24}
                  className="size-6 rounded-[6px]"
                />
              ) : (
                <BrandMark />
              )}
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
                  <AnimatedIcon kind="panel-close" className="size-4" />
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
                  <AnimatedIcon kind="panel-open" className="size-4" />
                </Button>
              </Tooltip>
            </div>
          ) : null}

          <nav aria-label="Primary navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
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
                      <AnimatedIcon kind={item.icon} active={active} className="size-4 shrink-0" />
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
            content={
              isCollapsed ? `${displayUser.name} (${displayUser.email})` : "Open profile settings"
            }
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
              <UserAvatar name={displayUser.name} image={displayUser.image} size="md" />
              {!isCollapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {displayUser.name}
                  </p>
                  <p className="truncate text-[13px] text-muted-foreground">{displayUser.email}</p>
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
              <AnimatedIcon kind="logout" className="size-4 shrink-0" />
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
                <AnimatedIcon kind="close" className="size-4" />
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
              <AnimatedIcon kind="menu" className="size-4" />
            </Button>
            <Tooltip content="Quick jump to commands and actions (Ctrl+K)" side="bottom">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="h-8 gap-2 text-muted-foreground"
              >
                <AnimatedIcon kind="search" className="size-3.5" />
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
                  <AnimatedIcon kind="loader" active className="size-3" />
                  Waking the server
                </span>
              </Tooltip>
            ) : null}
            <div ref={notifRef} className="relative">
              <Tooltip content="Notifications" side="bottom">
                <button
                  type="button"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  aria-haspopup="menu"
                  onClick={handleBellToggle}
                  className="relative inline-flex size-8 items-center justify-center rounded-[12px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <AnimatedIcon kind="bell" active={unreadCount > 0} className="size-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
                  ) : null}
                </button>
              </Tooltip>

              <AnimatePresence>
                {notifOpen ? (
                  <motion.div
                    role="menu"
                    aria-label="Notifications menu"
                    variants={POPOVER_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="fixed top-13 right-3 left-3 z-50 overflow-hidden rounded-[16px] border border-border bg-popover text-popover-foreground shadow-lg sm:absolute sm:top-10 sm:right-0 sm:left-auto sm:w-80"
                  >
                    <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                      <span className="text-[14px] font-semibold">Notifications</span>
                      {notifItems.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setClearNotifsOpen(true)}
                          className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          <AnimatedIcon kind="trash" className="size-3" />
                          Clear
                        </button>
                      ) : null}
                    </div>

                    {notifItems.length === 0 ? (
                      <div className="px-4 py-6 text-center text-[13px] text-muted-foreground">
                        No notifications yet.
                      </div>
                    ) : (
                      <div className="max-h-72 divide-y divide-border overflow-y-auto">
                        {notifItems.slice(0, 5).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotifItemClick(item)}
                            className={cn(
                              "flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/70",
                              item.readAt ? "opacity-75" : "bg-accent/35"
                            )}
                          >
                            <span
                              className={cn(
                                "mt-1.5 size-2 shrink-0 rounded-full",
                                item.readAt ? "bg-transparent" : "bg-primary"
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  "line-clamp-2 text-[13px]",
                                  item.readAt
                                    ? "font-normal text-muted-foreground"
                                    : "font-medium text-foreground"
                                )}
                              >
                                {item.message}
                              </p>
                              <p className="mt-0.5 text-[12px] text-muted-foreground">
                                {new Date(item.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="border-t border-border px-3.5 py-2">
                      <Link
                        href="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block w-full rounded-[8px] py-1 text-center text-[13px] font-medium text-primary transition-colors hover:bg-secondary"
                      >
                        {hasMoreNotifs ? "Read more" : "View all notifications"}
                      </Link>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            <ThemeSwitch />
            <Tooltip content="Account settings" side="bottom">
              <Link
                href="/settings"
                aria-label="Profile settings"
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar name={displayUser.name} image={displayUser.image} size="sm" />
              </Link>
            </Tooltip>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden p-[var(--mobile-page-pad)] sm:px-6 sm:py-6">
          <PageReveal routeKey={pathname}>{children}</PageReveal>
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

      <ConfirmDialog
        open={clearNotifsOpen}
        title="Clear all notifications?"
        description="This permanently deletes all notifications from your account."
        confirmLabel="Yes, clear"
        cancelLabel="No"
        destructive
        loading={clearingNotifs}
        onConfirm={handleClearHeaderNotifications}
        onOpenChange={(open) => {
          if (!open && !clearingNotifs) setClearNotifsOpen(false);
        }}
      />

      {!user.profileCompleted ? (
        <CompleteProfileModal user={user} cloudinaryEnabled={cloudinaryEnabled} />
      ) : null}
    </div>
  );
}
