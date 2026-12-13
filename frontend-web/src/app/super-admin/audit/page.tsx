"use client";

import React, { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>("/scolarite/audit-logs?limit=50");
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <PlatformShell expectedRoles={["SUPER_ADMIN", "DIRECTION", "ADMIN"]}>
      {() => (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                <Activity className="h-6 w-6 text-purple-600" />
                Journal d&apos;Audit &amp; Traçabilité
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Historique des opérations critiques sur la scolarité, les séances EDT et les présences.
              </p>
            </div>
            <button
              onClick={load}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold hover:bg-gray-50 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" /> Actualiser
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-gray-500 font-semibold">Chargement des journaux...</div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center text-gray-500">Aucun événement d&apos;audit enregistré.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase font-black tracking-wider border-b border-gray-100">
                    <tr>
                      <th className="px-5 py-3">Date &amp; Heure</th>
                      <th className="px-5 py-3">Action</th>
                      <th className="px-5 py-3">Ressource</th>
                      <th className="px-5 py-3">Acteur</th>
                      <th className="px-5 py-3">Détails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/70">
                        <td className="px-5 py-3 font-mono text-gray-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString("fr-DZ")}
                        </td>
                        <td className="px-5 py-3">
                          <span className="rounded-lg bg-purple-100 text-purple-800 px-2 py-0.5 font-mono font-bold">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold text-navy">{log.targetResource}</td>
                        <td className="px-5 py-3 text-gray-700">
                          {log.actor ? `${log.actor.firstName} ${log.actor.lastName} (@${log.actor.pseudo})` : "Système"}
                        </td>
                        <td className="px-5 py-3 text-gray-500 font-mono truncate max-w-xs">
                          {log.details ? JSON.stringify(log.details) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </PlatformShell>
  );
}
