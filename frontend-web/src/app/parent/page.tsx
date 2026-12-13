"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Calendar, CheckCircle2, CreditCard, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";
import { apiFetch, formatDa } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";

function ParentContent({ parentId, firstName }: { parentId: string; firstName: string }) {
  const [children, setChildren] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<any[]>(`/users/parent/${encodeURIComponent(parentId)}/children`)
      .then((list) => {
        setChildren(list);
        if (list.length > 0) setSelectedStudentId(list[0].student.id);
      })
      .finally(() => setLoading(false));
  }, [parentId]);

  const activeChild = children.find((c) => c.student.id === selectedStudentId) || children[0];
  const allAttendances = activeChild?.attendances || [];
  const presentCount = allAttendances.filter((a: any) => a.status === "PRESENT").length;
  const lateCount = allAttendances.filter((a: any) => a.status === "RETARD").length;
  const presenceRate =
    allAttendances.length > 0 ? Math.round(((presentCount + lateCount) / allAttendances.length) * 100) : 100;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Espace Famille — {firstName}
          </h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Suivi pédagogique, historique d&apos;assiduité validé par l&apos;école, statut F02.6 et échéanciers en DA.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {children.length > 0 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-navy"
            >
              {children.map((c) => (
                <option key={c.student.id} value={c.student.id}>
                  {c.student.firstName} {c.student.lastName} ({c.student.levelCode})
                </option>
              ))}
            </select>
          )}
          <Link
            href="/parent/planning"
            className="inline-flex items-center gap-2 rounded-2xl bg-orange px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-orange/20 hover:bg-orange-dark"
          >
            <Calendar className="h-4 w-4" /> EDT Enfant
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Chargement des dossiers familiaux...</div>
      ) : !activeChild ? (
        <div className="bg-white rounded-3xl p-10 text-center text-gray-500">
          Aucun enfant rattaché à votre compte pour le moment. Contactez le secrétariat.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Élève suivi"
              value={`${activeChild.student.firstName} ${activeChild.student.lastName}`}
              subtitle={`Niveau ${activeChild.student.levelCode || "N/A"} • @${activeChild.student.pseudo}`}
              icon={UserCheck}
              color="turquoise"
            />
            <StatCard
              title="Statut Accès F02.6"
              value={activeChild.accessGranted ? "Autorisé" : "Bloqué"}
              subtitle={activeChild.accessStatus}
              icon={activeChild.accessGranted ? ShieldCheck : ShieldAlert}
              color={activeChild.accessGranted ? "turquoise" : "orange"}
            />
            <StatCard
              title="Taux d'Assiduité"
              value={`${presenceRate}%`}
              subtitle={`${allAttendances.length} séance(s) pointée(s)`}
              icon={Award}
              color="navy"
            />
            <StatCard
              title="Présences Confirmées"
              value={presentCount}
              subtitle={`${lateCount} retard(s)`}
              icon={CheckCircle2}
              color="purple"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-orange" /> Échéanciers &amp; Facturation (DA)
              </h2>
              {activeChild.enrollments?.map((enr: any) => (
                <div key={enr.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm font-black text-navy">
                    <span>Dossier {enr.reference}</span>
                    <span className="text-orange">{formatDa(enr.totalAmountDa)}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Offres : {enr.items?.map((i: any) => i.offer?.title).join(" + ")}
                  </div>
                  <div className="space-y-1 pt-2 border-t border-gray-200/70">
                    {enr.payments?.map((p: any) => (
                      <div key={p.id} className="flex justify-between text-xs">
                        <span>Tranche {p.installmentNum}</span>
                        <span>{formatDa(p.amountDa)}</span>
                        <span className={p.status === "PAYE" ? "font-bold text-emerald-700" : "font-bold text-amber-700"}>
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-black text-navy flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-turquoise" /> Derniers Émargements
                </h2>
                <Link
                  href="/parent/presences"
                  className="text-xs font-black text-orange hover:underline"
                >
                  Historique complet &amp; filtres →
                </Link>
              </div>

              {allAttendances.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune séance pointée récemment.</p>
              ) : (
                <div data-testid="parent-attendance-history" className="space-y-3">
                  {allAttendances.slice(0, 4).map((att: any) => (
                    <div
                      key={att.id}
                      className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-navy">{att.session?.title}</div>
                        <div className="text-xs text-gray-500">
                          {att.session?.subject?.name} •{" "}
                          {att.session?.startTime ? new Date(att.session.startTime).toLocaleDateString("fr-DZ") : ""}
                          {att.session?.teacher
                            ? ` • Prof. ${att.session.teacher.firstName} ${att.session.teacher.lastName}`
                            : ""}
                        </div>
                        <div className="text-[10px] text-teal-dark font-bold mt-0.5">
                          ✓ Pointé et accepté par Vie Scolaire / Administration
                        </div>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-black shrink-0 ${
                          att.status === "PRESENT"
                            ? "bg-emerald-100 text-emerald-800"
                            : att.status === "ABSENT"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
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
        </>
      )}
    </div>
  );
}

export default function ParentDashboardPage() {
  return (
    <PlatformShell expectedRoles={["PARENT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <ParentContent parentId={user.id} firstName={user.firstName} />}
    </PlatformShell>
  );
}
