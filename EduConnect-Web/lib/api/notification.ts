import { apiRequest } from "./client";

export type NotificationRecord = {
  notificationId: string;
  title: string;
  message: string;
  type: number;
  isRead: boolean;
  createdAt: string;
};

const norm = (raw: Record<string, unknown>): NotificationRecord => ({
  notificationId: String(raw.notificationId ?? raw.NotificationId ?? ""),
  title: String(raw.title ?? raw.Title ?? ""),
  message: String(raw.message ?? raw.Message ?? ""),
  type: Number(raw.type ?? raw.Type ?? 0),
  isRead: Boolean(raw.isRead ?? raw.IsRead ?? false),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
});

export const fetchNotifications = async () => {
  const data = await apiRequest<Record<string, unknown>[]>("/api/notification");
  return (data ?? []).map(norm);
};

export const markNotificationRead = async (id: string) =>
  apiRequest<void>(`/api/notification/${id}/read`, { method: "PUT" });

export const markAllNotificationsRead = async () =>
  apiRequest<void>("/api/notification/read-all", { method: "PUT" });
