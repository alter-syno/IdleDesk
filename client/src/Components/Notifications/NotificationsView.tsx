"use client";

import { Bell, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AnimatedList,
  AnimatedListItem,
  SkeletonCrossfade,
} from "@/Components/Motion/MotionPrimitives";
import { Badge } from "@/Components/Ui/Badge";
import { Button } from "@/Components/Ui/Button";
import { Skeleton } from "@/Components/Ui/Skeleton";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import { formatLimitTypeLabel } from "@/Lib/Limits/Format";
import type { Notification, NotificationsPage } from "@/Types/Contract";

export function NotificationsView() {
  const [items, setItems] = useState<Notification[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  async function load(cursor?: string) {
    try {
      const url = cursor
        ? `/api/notifications?cursor=${encodeURIComponent(cursor)}`
        : "/api/notifications";
      const res = await apiFetch(url);
      if (!res.ok) throw new Error("Failed to load notifications");
      const data = (await res.json()) as NotificationsPage;
      setItems((prev) => (cursor ? [...prev, ...data.items] : data.items));
      setNextCursor(data.nextCursor);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load notifications");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await apiFetch("/api/notifications");
        if (!res.ok) throw new Error("Failed to load notifications");
        const data = (await res.json()) as NotificationsPage;
        if (!active) return;
        setItems(data.items);
        setNextCursor(data.nextCursor);
      } catch (err) {
        if (active) {
          toast.error(err instanceof Error ? err.message : "Could not load notifications");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkRead(id: string) {
    try {
      const res = await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Could not mark as read");
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update notification");
    }
  }

  if (loading) {
    return (
      <SkeletonCrossfade
        loading={loading}
        skeleton={<Skeleton className="h-48 w-full rounded-lg" />}
      >
        <div />
      </SkeletonCrossfade>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">In-app reset reminders and status updates.</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Bell className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">No notifications yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Alerts appear here when a limit is due today, soon, or ready.
          </p>
        </div>
      ) : (
        <AnimatedList className="divide-y divide-border rounded-lg border border-border bg-card overflow-hidden">
          {items.map((item) => {
            const unread = !item.readAt;
            return (
              <AnimatedListItem
                key={item.id}
                layoutId={`notif-${item.id}`}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                  unread ? "bg-accent/30" : ""
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        item.kind === "RESET" ? "ready" : item.kind === "SOON" ? "soon" : "outline"
                      }
                    >
                      {item.kind}
                    </Badge>
                    <Badge>{formatLimitTypeLabel(item.type)}</Badge>
                    {unread ? (
                      <span className="size-2 rounded-full bg-primary" aria-label="Unread" />
                    ) : null}
                  </div>
                  <p className="text-sm text-foreground">{item.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()} ·{" "}
                    <Link href={`/agents/${item.agentId}`} className="underline">
                      Open agent
                    </Link>
                  </p>
                </div>

                {unread ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkRead(item.id)}
                  >
                    <Check className="size-3.5" />
                    Mark read
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">Read</span>
                )}
              </AnimatedListItem>
            );
          })}
        </AnimatedList>
      )}

      {nextCursor ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingMore}
            onClick={() => {
              setLoadingMore(true);
              load(nextCursor);
            }}
          >
            {loadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
