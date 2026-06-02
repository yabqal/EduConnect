"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fetchNotifications, markAllNotificationsRead, type NotificationRecord } from "@/lib/api/notification";

export default function NotificationCenter() {
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const emitUpdate = () => {
    window.dispatchEvent(new Event("notifications:updated"));
  };

  const load = async () => {
    setLoading(true);
    try {
      const nextItems = await fetchNotifications();
      setItems(nextItems);

      if (nextItems.some((item) => !item.isRead)) {
        await markAllNotificationsRead();
        setItems(nextItems.map((item) => ({ ...item, isRead: true })));
        emitUpdate();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to load notifications");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="soft-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-foreground">Inbox</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Platform alerts, approvals, and system messages from the backend API.
            </p>
          </div>
          <Button variant="outline" onClick={load}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="soft-panel overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/40" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No notifications yet.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <div
                key={item.notificationId}
                className="flex flex-wrap items-start gap-4 px-6 py-5"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{item.message}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : "Recently"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}