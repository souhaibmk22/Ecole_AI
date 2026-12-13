"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Calendar,
  FileText,
  GraduationCap,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";

interface ScolariteStats {
  superAdminCount: number;
  adminCount: number;
  vieScolaireCount: number;
  profCount: number;
  studentCount: number;
  parentCount: number;
  classCount: number;
  sessionCount: number;
  enrollmentCount: number;
}

export default function SuperAdminPage() {
  const [stats, setStats] = useState<ScolariteStats | null>(null);

  useEffect(() => {
    apiFetch<ScolariteStats>("/scolarite/stats")
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  return (
    <PlatformShell expectedRoles={["SUPER_ADMIN", "DIRECTION"]}>
      {({ user }) => (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black uppercase tracking-widest mb-2">
                <ShieldCheck className="h-3.5 w-3.5" />
                Direction Générale / Super Admin
              </div>
              <h1 className="text-3xl font-black text-navy tracking-tight">
                Pilotage de l&apos;Établissement — {user.firstName} {user.lastName}
              </h1>
              <p className="text-sm text-gray-500 font-medium mt-1">
                Supervision globale de l&apos;école SoutienPlus : effectifs, planning hebdomadaire, caisse DA et audit de sécurité.
              </p>
            </div>
            <Link
              href="/admin/planning"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-orange text-white font-black text-sm shadow-lg shadow-orange/20 hover:bg-orange-dark transition-all"
            >
              <Calendar className="h-4 w-4" />
              Gérer l&apos;Emploi du Temps
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Direction & Admins"
              value={(stats?.superAdminCount ?? 0) + (stats?.adminCount ?? 0) + (stats?.vieScolaireCount ?? 0)}
              subtitle="Pilotage, Caisse & Vie Scolaire"
              icon={ShieldCheck}
              color="purple"
            />
            <StatCard
              title="Élèves Actifs"
              value={stats?.studentCount ?? "—"}
              subtitle={`${stats?.parentCount ?? 0} parents rattachés`}
              icon={GraduationCap}
              color="turquoise"
            />
            <StatCard
              title="Enseignants"
              value={stats?.profCount ?? "—"}
              subtitle={`${stats?.classCount ?? 0} groupes / classes ouverts`}
              icon={Users}
              color="navy"
            />
            <StatCard
              title="Séances & Dossiers"
              value={`${stats?.sessionCount ?? 0} / ${stats?.enrollmentCount ?? 0}`}
              subtitle="Séances EDT / Dossiers DA"
              icon={Calendar}
              color="orange"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Link
              href="/admin/planning"
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-orange/40 transition-all group"
            >
              <div className="h-12 w-12 rounded-2xl bg-blue-vlight text-orange flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-navy group-hover:text-orange transition-colors">
                Emploi du Temps (EDT)
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Planifier, modifier ou annuler des séances avec détection automatique des conflits salle &amp; prof.
              </p>
            </Link>

            <Link
              href="/admin/classes"
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-turquoise/40 transition-all group"
            >
              <div className="h-12 w-12 rounded-2xl bg-turquoise/10 text-turquoise flex items-center justify-center mb-4">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-navy group-hover:text-turquoise transition-colors">
                Classes &amp; Salles
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Gérer les groupes par niveau (5AP, 4AM, 3AS BAC, Adultes) et affecter les enseignants.
              </p>
            </Link>

            <Link
              href="/admin"
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all group"
            >
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <Wallet className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-navy group-hover:text-emerald-700 transition-colors">
                Caisse DA &amp; F02.6
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Validation financière, encaissement des tranches en Dinars Algériens et matrice des 4 statuts.
              </p>
            </Link>

            <Link
              href="/super-admin/audit"
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-purple-300 transition-all group"
            >
              <div className="h-12 w-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mb-4">
                <Activity className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-navy group-hover:text-purple-700 transition-colors">
                Journal d&apos;Audit
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Traçabilité complète des séances planifiées, paiements encaissés et dérogations administratives.
              </p>
            </Link>
          </div>

          <div className="bg-navy rounded-3xl p-7 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-turquoise flex items-center gap-2">
                <FileText className="h-4 w-4" /> Architecture Microservices Sprint 2
              </p>
              <h2 className="text-xl font-black mt-1">
                MS-Auth • MS-Catalogue • MS-Inscription • MS-Scolarite
              </h2>
              <p className="text-xs text-white/75 mt-1">
                Chaque création de séance dans le planning initialise automatiquement les présences des élèves autorisés et émet des notifications ciblées.
              </p>
            </div>
            <Link
              href="/admin/presences"
              className="shrink-0 px-5 py-2.5 rounded-xl bg-turquoise text-white text-xs font-black hover:opacity-90 transition-opacity"
            >
              Contrôle des Présences
            </Link>
          </div>
        </div>
      )}
    </PlatformShell>
  );
}
