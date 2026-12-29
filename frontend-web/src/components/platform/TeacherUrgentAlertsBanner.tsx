"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AppNotification } from "@/lib/types";
import {
  fetchMyNotificationsAction,
  markNotificationReadAction,
  getRealtimeTokenAction,
} from "@/lib/notifications/actions";
import { getRealtimeSocket } from "@/lib/socket";

export default function TeacherUrgentAlertsBanner() {
  const [alerts, setAlerts] = useState<AppNotification[]>([]);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await fetchMyNotificationsAction();
      if (res.success && Array.isArray(res.data)) {
        setAlerts(
          res.data.filter(
            (n) =>
              !n.isRead &&
              (String(n.type).toUpperCase() === "TEACHER_URGENT_ABSENCE" ||
                String(n.title).toLowerCase().includes("absence urgente") ||
                String(n.title).toLowerCase().includes("retard urgent"))
          )
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAlerts();
    let active = true;
    let cleanup: (() => void) | undefined;

    getRealtimeTokenAction()
      .then((token) => {
        if (!active || !token) return;
        const socket = getRealtimeSocket(token);
        if (!socket) return;
        const onRefresh = () => {
          loadAlerts();
        };
        socket.on("notification:new", onRefresh);
        socket.on("notifications:refresh", onRefresh);
        cleanup = () => {
          socket.off("notification:new", onRefresh);
          socket.off("notifications:refresh", onRefresh);
        };
      })
      .catch(() => {});

    return () => {
      active = false;
      cleanup?.();
    };
  }, [loadAlerts]);

  const handleDismiss = async (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    await markNotificationReadAction(id).catch(() => {});
  };

  if (alerts.length === 0) return null;

  return (
    <div className="rounded-3xl bg-rose-50 border-2 border-rose-300 p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-rose-800">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <h2 className="text-sm font-black uppercase tracking-wide">
            Alertes urgentes enseignants ({alerts.length})
          </h2>
        </div>
        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white">
          Action requise
        </span>
      </div>

      <div className="space-y-2">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="bg-white rounded-2xl border border-rose-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-black text-rose-900">{alert.title}</div>
              <div className="text-xs text-navy/80 mt-0.5">{alert.message}</div>
              <div className="text-[10px] text-navy/45 mt-0.5">
                {alert.createdAt ? new Date(alert.createdAt).toLocaleString("fr-DZ") : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDismiss(alert.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Marquer comme traité
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
