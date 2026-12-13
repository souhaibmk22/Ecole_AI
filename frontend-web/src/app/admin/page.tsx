"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Check, CreditCard, RefreshCw, Shield, Users, Wallet } from "lucide-react";
import { AccessStatus, apiFetch, formatDa } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";

const STATUS_OPTIONS: { value: AccessStatus; label: string; color: string }[] = [
  { value: "VALIDE_AUTORISE", label: "Validé & Autorisé", color: "bg-emerald-100 text-emerald-800" },
  { value: "VALIDE_NON_AUTORISE", label: "Validé mais Non Autorisé", color: "bg-amber-100 text-amber-800" },
  { value: "NON_VALIDE_AUTORISE", label: "Non Validé mais Autorisé (Dérogation)", color: "bg-blue-100 text-blue-800" },
  { value: "NON_VALIDE_NON_AUTORISE", label: "Non Validé & Non Autorisé", color: "bg-red-100 text-red-800" },
];

export default function AdminDashboardPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [enr, scStats] = await Promise.all([
        apiFetch<any[]>("/enrollments"),
        apiFetch<any>("/scolarite/stats").catch(() => null),
      ]);
      setEnrollments(enr);
      setStats(scStats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (enrollmentId: string, accessStatus: AccessStatus) => {
    try {
      setBusyId(enrollmentId);
      await apiFetch(`/enrollments/${enrollmentId}/access-status`, {
        method: "PATCH",
        body: JSON.stringify({
          accessStatus,
          note: `Mise à jour manuelle par Agent Administratif (${accessStatus})`,
        }),
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handlePayInstallment = async (scheduleId: string) => {
    try {
      setBusyId(scheduleId);
      await apiFetch(`/payments/${scheduleId}/pay`, {
        method: "POST",
        body: JSON.stringify({ method: "ESPECES_GUICHET" }),
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const totalCollectedDa = enrollments
    .flatMap((e) => e.payments || [])
    .filter((p: any) => p.status === "PAYE")
    .reduce((acc: number, p: any) => acc + (p.amountDa || 0), 0);

  return (
    <PlatformShell expectedRoles={["ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                <Shield className="h-6 w-6 text-orange" />
                Administration &amp; Caisse Physique (Dinars DA)
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Validation des dossiers, encaissement des tranches et gestion de la{" "}
                <strong>matrice des 4 statuts d&apos;autorisation (F02.6)</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/planning"
                className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-orange-dark"
              >
                <Calendar className="h-4 w-4" /> Planning EDT
              </Link>
              <Link
                href="/admin/classes"
                className="inline-flex items-center gap-2 rounded-xl bg-turquoise px-4 py-2 text-xs font-black text-white shadow-sm hover:opacity-90"
              >
                <Users className="h-4 w-4" /> Classes
              </Link>
              <button
                onClick={loadData}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold hover:bg-gray-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" /> Actualiser
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StatCard
              title="Dossiers d'inscription"
              value={enrollments.length}
              subtitle="Suivi administratif actif"
              icon={Shield}
              color="orange"
            />
            <StatCard
              title="Recettes Encaissées"
              value={formatDa(totalCollectedDa)}
              subtitle="Guichet & Paiement en ligne"
              icon={Wallet}
              color="turquoise"
            />
            <StatCard
              title="Séances Planifiées"
              value={stats?.sessionCount ?? "—"}
              subtitle={`${stats?.classCount ?? 0} groupes actifs`}
              icon={Calendar}
              color="navy"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">Chargement des dossiers d&apos;inscription...</div>
          ) : (
            <div className="space-y-4">
              {enrollments.map((enr) => {
                const currentBadge = STATUS_OPTIONS.find((s) => s.value === enr.accessStatus);
                return (
                  <div
                    key={enr.id}
                    data-testid={`admin-enrollment-${enr.reference}`}
                    className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-gray-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-black text-orange">{enr.reference}</span>
                          <span className="text-base font-bold text-navy">
                            {enr.student?.firstName} {enr.student?.lastName}
                          </span>
                          <span className="text-xs text-gray-500">
                            (@{enr.student?.pseudo} • {enr.student?.levelCode || "N/A"})
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${currentBadge?.color || ""}`}>
                            {currentBadge?.label}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-600">
                          Offres : <strong>{enr.items?.map((i: any) => i.offer.title).join(" + ")}</strong> • Total :{" "}
                          <strong className="text-navy">{formatDa(enr.totalAmountDa)}</strong> ({enr.paymentMode})
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Statut autorisation"
                          data-testid={`status-select-${enr.reference}`}
                          disabled={busyId === enr.id}
                          value={enr.accessStatus}
                          onChange={(e) => handleStatusChange(enr.id, e.target.value as AccessStatus)}
                          className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-navy"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {enr.payments?.map((p: any) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-2xl border border-gray-100 bg-gray-50 px-3 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-bold text-navy">
                              Tranche {p.installmentNum} — {formatDa(p.amountDa)}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              {p.status} {p.receiptNumber ? `• ${p.receiptNumber}` : ""}
                            </div>
                          </div>
                          {p.status !== "PAYE" ? (
                            <button
                              data-testid={`pay-btn-${enr.reference}-${p.installmentNum}`}
                              disabled={busyId === p.id}
                              onClick={() => handlePayInstallment(p.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <CreditCard className="h-3 w-3" /> Encaisser
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <Check className="h-3.5 w-3.5" /> Payé
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
