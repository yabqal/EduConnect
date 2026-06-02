"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getAuthRole } from "@/lib/auth/session";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationRecord,
} from "@/lib/api/notification";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const role = getAuthRole();
  const inboxHref =
    role === "Admin"
      ? "/admin/notifications"
      : role === "Institution"
        ? "/institution/notifications"
        : role === "Instructor"
          ? "/instructor/notifications"
          : "/use-mobile-app";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchNotifications());
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handleUpdate = () => {
      load();
    };

    window.addEventListener("notifications:updated", handleUpdate);
    return () => window.removeEventListener("notifications:updated", handleUpdate);
  }, [load]);

  const unread = items.filter((n) => !n.isRead).length;

  const handleRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n)));
      window.dispatchEvent(new Event("notifications:updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark read");
    }
  };

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      window.dispatchEvent(new Event("notifications:updated"));
      toast.success("All notifications marked read");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Notifications"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        className="relative"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 ? (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </Button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold">Notifications</span>
              {unread > 0 ? (
                <button type="button" className="text-xs text-primary hover:underline" onClick={handleReadAll}>
                  Mark all read
                </button>
              ) : null}
            </div>
            <div className="border-b border-border px-4 py-2">
              <Button asChild variant="outline" size="sm" className="w-full justify-center">
                <Link href={inboxHref} onClick={() => setOpen(false)}>
                  Open full inbox
                </Link>
              </Button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {loading ? (
                <p className="p-4 text-sm text-muted-foreground">Loading...</p>
              ) : items.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">No notifications</p>
              ) : (
                items.map((n) => (
                  <button
                    key={n.notificationId}
                    type="button"
                    className={`w-full border-b border-border px-4 py-3 text-left text-sm hover:bg-muted/50 ${
                      n.isRead ? "opacity-60" : ""
                    }`}
                    onClick={() => !n.isRead && handleRead(n.notificationId)}
                  >
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
