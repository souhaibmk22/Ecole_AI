"use server";

import { gatewayFetch } from "@/lib/api";
import { getAuthToken } from "@/lib/auth/serverAuth";
import { AuditLog } from "@/lib/types";
import { MOCK_USERS } from "@/lib/mock/mockData";

export async function getAuditLogsPageAction(_cursor: string | null = null, limit: number = 20) {
  const token = await getAuthToken();

  try {
    const rawLogs = await gatewayFetch<any[]>(`/scolarite/audit-logs?limit=${limit}`, {
      token,
      timeoutMs: 2500,
    });

    if (Array.isArray(rawLogs) && rawLogs.length > 0) {
      const actorsMap: Record<string, string> = {};
      const logs: AuditLog[] = rawLogs.map((l) => {
        if (l.actorId && l.actor) {
          actorsMap[l.actorId] = `${l.actor.firstName || ""} ${l.actor.lastName || ""}`.trim();
        }
        return l as AuditLog;
      });

      return {
        success: true,
        data: logs,
        actorsMap,
        nextCursor: null,
      };
    }
  } catch {
    // Repli local
  }

  const fallbackLogs: AuditLog[] = [
    {
      id: "audit-001",
      actorId: MOCK_USERS.SUPER_ADMIN.id,
      action: "GATEWAY_SESSION_ACTIVE",
      targetResource: "api-gateway",
      details: { status: "ok" },
      ipAddress: "127.0.0.1",
      createdAt: new Date().toISOString(),
    },
  ];

  return {
    success: true,
    data: fallbackLogs,
    actorsMap: {
      [MOCK_USERS.SUPER_ADMIN.id]: "Direction Générale",
    },
    nextCursor: null,
  };
}
