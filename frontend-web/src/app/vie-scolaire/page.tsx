"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Calendar, CheckCircle2, ClipboardCheck, Clock, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";

export default function VieScolaireDashboardPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<any>("/scolarite/vie-scolaire/summary")
      .then(setSummary)
      .finally(() => setLoading(false));
  }, []);

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-navy tracking-tight">
                Vie Scolaire &amp; Assiduité — {user.firstName} {user.lastName}
              </h1>
              <p className="text-sm text-gray-500 font-medium mt-1">
                Supervision quotidienne des présences élèves, émargement des enseignants et suivi des retards/absences.
              </p>
            </div>
            <Link
              href="/admin/presences"
              className="inline-flex items-center gap-2 rounded-2xl bg-orange px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange/20 hover:bg-orange-dark"
            >
              <ClipboardCheck className="h-4 w-4" /> Faire l&apos;Appel / Présences Profs
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Séances Actives"
              value={summary?.sessionsCount ?? "—"}
              subtitle="Planning scolaire suivi"
              icon={Calendar}
              color="navy"
            />
            <StatCard
              title="Présences Élèves"
              value={summary?.studentPresentCount ?? "—"}
              subtitle="Émargements validés"
              icon={CheckCircle2}
              color="turquoise"
            />
            <StatCard
              title="Absences & Retards Élèves"
              value={(summary?.studentAbsentCount ?? 0) + (summary?.studentLateCount ?? 0)}
              subtitle={`${summary?.studentAbsentCount ?? 0} abs. • ${summary?.studentLateCount ?? 0} retards`}
              icon={UserX}
              color="orange"
            />
            <StatCard
              title="Alertes Professeurs"
              value={summary?.teacherAlertSessions?.length ?? "—"}
              subtitle="Absences ou retards profs"
              icon={AlertTriangle}
              color="purple"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">Chargement de la synthèse Vie Scolaire...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Alertes professeurs */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-navy flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    Suivi Présence Enseignants
                  </h2>
                  <Link href="/admin/presences" className="text-xs font-bold text-orange hover:underline">
                    Pointer un prof →
                  </Link>
                </div>

                {(summary?.teacherAlertSessions || []).length === 0 ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-bold text-emerald-800">
                    ✓ Aucune absence ou retard professeur signalé sur les séances programmées.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {summary.teacherAlertSessions.map((s: any) => (
                      <div key={s.id} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-navy">
                            Prof. {s.teacher?.firstName} {s.teacher?.lastName}
                          </span>
                          <span className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 font-black">
                            {s.teacherPresence}
                          </span>
                        </div>
                        <div className="text-gray-600">
                          {s.title} • {s.classGroup?.name || "Groupe libre"} •{" "}
                          {new Date(s.startTime).toLocaleDateString("fr-DZ")}
                        </div>
                        {s.teacherPresenceNote && (
                          <div className="text-amber-900 font-semibold">Motif : {s.teacherPresenceNote}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dernières absences élèves */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-navy flex items-center gap-2">
                    <Clock className="h-5 w-5 text-turquoise" />
                    Dernières Absences &amp; Retards Élèves
                  </h2>
                  <Link href="/admin/presences" className="text-xs font-bold text-turquoise hover:underline">
                    Feuilles d&apos;appel →
                  </Link>
                </div>

                {(summary?.recentAbsences || []).length === 0 ? (
                  <div className="rounded-2xl bg-gray-50 p-6 text-center text-xs text-gray-500">
                    Aucune absence ni retard enregistré récemment.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {summary.recentAbsences.map((att: any) => (
                      <div
                        key={att.id}
                        className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-navy">
                            {att.student?.firstName} {att.student?.lastName}{" "}
                            <span className="font-mono text-gray-400">@{att.student?.pseudo}</span>
                          </div>
                          <div className="text-gray-500">
                            {att.session?.title} • {att.session?.classGroup?.name || att.session?.subject?.name}
                          </div>
                        </div>
                        <span
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-black ${
                            att.status === "ABSENT" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {att.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
