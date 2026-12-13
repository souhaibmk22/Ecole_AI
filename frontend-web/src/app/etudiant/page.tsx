"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Calendar, CreditCard, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { apiFetch, formatDa, ProfileDto } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import { AuthUser } from "@/lib/auth";

function StudentDashboardContent({ user }: { user: AuthUser }) {
  const [students, setStudents] = useState<ProfileDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>(user.role === "ETUDIANT" ? user.id : "");
  const [accessData, setAccessData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.role === "ETUDIANT") {
      setStudents([user as unknown as ProfileDto]);
      setSelectedId(user.id);
      setLoading(false);
    } else {
      apiFetch<ProfileDto[]>("/users?role=ETUDIANT")
        .then((list) => {
          setStudents(list);
          if (list.length > 0) setSelectedId(list[0].id);
        })
        .finally(() => setLoading(false));
    }
  }, [user]);

  useEffect(() => {
    if (!selectedId) return;
    apiFetch(`/enrollments/student/${selectedId}/access`).then(setAccessData);
  }, [selectedId]);

  const currentStudent = students.find((s) => s.id === selectedId) || (user as unknown as ProfileDto);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy">
            Espace Élève / Apprenant — {currentStudent?.firstName} {currentStudent?.lastName}
          </h1>
          <p className="text-sm text-gray-500 font-medium">
            Vérification en temps réel de la règle transverse <strong>F02.6</strong> (Matrice des 4 statuts).
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user.role !== "ETUDIANT" && students.length > 0 && (
            <select
              data-testid="portal-student-select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold shadow-xs"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} (@{s.pseudo})
                </option>
              ))}
            </select>
          )}
          <Link
            href="/etudiant/planning"
            className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-xs font-black text-white shadow-sm hover:bg-orange-dark"
          >
            <Calendar className="h-4 w-4" /> Mon Emploi du Temps
          </Link>
        </div>
      </div>

      {loading || !accessData ? (
        <div className="py-12 text-center text-gray-500">Vérification des autorisations d&apos;accès...</div>
      ) : (
        <div className="space-y-6">
          <div
            data-testid="access-status-card"
            className={`rounded-3xl border p-6 shadow-sm ${
              accessData.accessGranted
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-red-300 bg-red-50 text-red-950"
            }`}
          >
            <div className="flex items-start gap-4">
              {accessData.accessGranted ? (
                <ShieldCheck className="h-8 w-8 text-emerald-600 shrink-0" />
              ) : (
                <ShieldAlert className="h-8 w-8 text-red-600 shrink-0" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold">
                    {accessData.accessGranted
                      ? "ACCÈS AUTORISÉ AUX COURS & RESSOURCES"
                      : "ACCÈS REFUSÉ / BLOQUÉ"}
                  </h2>
                  <span className="rounded-md bg-white/80 px-2.5 py-0.5 text-xs font-mono font-bold border border-current/20">
                    {accessData.accessStatus}
                  </span>
                </div>
                <p className="mt-1 text-sm">{accessData.reason}</p>
                {currentStudent && (
                  <p className="mt-2 text-xs opacity-80">
                    Pseudo : <strong>{currentStudent.pseudo}</strong> • Niveau :{" "}
                    <strong>{currentStudent.levelCode || "N/A"}</strong> • Établissement :{" "}
                    <strong>{currentStudent.schoolOrigin || "Non renseigné"}</strong>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="text-base font-black text-navy flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-orange" />
              Mes Enseignements &amp; Ressources Pédagogiques
            </h3>

            {!accessData.accessGranted ? (
              <div
                data-testid="locked-courses-notice"
                className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 py-10 px-4 text-center"
              >
                <Lock className="h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm font-bold text-gray-700">
                  Classes, Emplois du temps et Devoirs verrouillés
                </p>
                <p className="text-xs text-gray-500 mt-1 max-w-md">
                  Conformément au règlement de l&apos;établissement, l&apos;accès aux groupes est activé uniquement après validation administrative ou dérogation.
                </p>
              </div>
            ) : (
              <div data-testid="unlocked-courses-list" className="grid gap-3 sm:grid-cols-2">
                {accessData.enrollments?.flatMap((e: any) =>
                  e.items.map((item: any) => (
                    <div key={item.id} className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                      <div className="text-sm font-bold text-navy">{item.offer.title}</div>
                      <div className="text-xs text-gray-600 mt-1">{item.offer.scheduleSummary || "EDT actif"}</div>
                      <span className="mt-2 inline-block rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        Accès Classe Actif ✓
                      </span>
                    </div>
                  )),
                )}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="text-base font-black text-navy flex items-center gap-2 mb-3">
              <CreditCard className="h-5 w-5 text-turquoise" />
              État Financier &amp; Échéanciers (DA)
            </h3>
            {currentStudent && currentStudent.canStudentViewFinance === false ? (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                🔒 Consultation financière restreinte par le parent. Demandez l&apos;autorisation parentale pour afficher le détail des paiements.
              </p>
            ) : (
              <div className="space-y-3">
                {accessData.enrollments?.map((enr: any) => (
                  <div key={enr.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <div className="flex justify-between text-sm font-bold text-navy">
                      <span>Dossier {enr.reference}</span>
                      <span>Total : {formatDa(enr.totalAmountDa)}</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {enr.payments?.map((p: any) => (
                        <div key={p.id} className="flex justify-between text-xs text-gray-600">
                          <span>Tranche {p.installmentNum}</span>
                          <span>{formatDa(p.amountDa)}</span>
                          <span className="font-bold">{p.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentPortalPage() {
  return (
    <PlatformShell expectedRoles={["ETUDIANT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <StudentDashboardContent user={user} />}
    </PlatformShell>
  );
}
