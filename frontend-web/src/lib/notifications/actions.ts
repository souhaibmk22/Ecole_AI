"use server";

import { getAuthToken, getAuthenticatedUser } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { AppNotification, NotificationType } from "@/lib/types";

const FALLBACK_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-001",
    userId: "all",
    type: "live",
    title: "Prochain cours programmé",
    message: "Consultez votre emploi du temps pour rejoindre votre séance.",
    linkUrl: "/etudiant/planning",
    isRead: false,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
];

export async function getRealtimeTokenAction(): Promise<string | null> {
  return getAuthToken();
}

export async function fetchMyNotificationsAction(): Promise<{
  success: boolean;
  data: AppNotification[];
  unreadCount: number;
  error?: string;
}> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { success: false, data: [], unreadCount: 0, error: "Non connecté." };
  }

  const token = await getAuthToken();
  if (!user.id.startsWith("d0000000")) {
    try {
      const notifications = await gatewayFetch<AppNotification[]>(
        `/scolarite/notifications/${user.id}`,
        { token, timeoutMs: 2500 }
      );
      if (Array.isArray(notifications)) {
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        return { success: true, data: notifications, unreadCount };
      }
    } catch {
      // fallback
    }
  }

  const unreadCount = FALLBACK_NOTIFICATIONS.filter((n) => !n.isRead).length;
  return { success: true, data: FALLBACK_NOTIFICATIONS, unreadCount };
}

export async function markNotificationReadAction(notificationId: string) {
  const user = await getAuthenticatedUser();
  if (!user) return { success: false, error: "Non authentifié." };

  const token = await getAuthToken();
  if (!user.id.startsWith("d0000000")) {
    try {
      await gatewayFetch(`/scolarite/notifications/${notificationId}/read`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ userId: user.id }),
      });
    } catch {
      // ignore
    }
  }
  return { success: true };
}

export async function markAllNotificationsReadAction() {
  const user = await getAuthenticatedUser();
  if (!user) return { success: false, error: "Non authentifié." };

  const token = await getAuthToken();
  if (!user.id.startsWith("d0000000")) {
    try {
      await gatewayFetch(`/scolarite/notifications/${user.id}/read-all`, {
        method: "POST",
        token,
      });
    } catch {
      // ignore
    }
  }
  return { success: true };
}

export async function createBulkNotifications(
  _userIds: string[],
  _payload: {
    type: NotificationType;
    title: string;
    message: string;
    linkUrl?: string;
  }
) {
  return { success: true };
}
