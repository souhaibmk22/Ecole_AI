"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, Clock, Lock, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";
import AttendanceHistoryBrowser, {
  NormalizedAttendanceItem,
} from "@/components/platform/AttendanceHistoryBrowser";

function StudentPresencesContent({ studentId }: { studentId: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<any>(`/scolarite/students/${encodeURIComponent(studentId)}/attendance`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [studentId]);

  const normalizedItems: NormalizedAttendanceItem[] = useMemo(
    () =>
      (data?.records || []).map((att: any) => ({
        id: att.id,
        sessionTitle: att.session?.title || "Séance",
        subjectName: att.session?.subject?.name,
        className: att.session?.classGroup?.name,
        teacherName: att.session?.teacher
          ? `${att.session.teacher.firstName} ${att.session.teacher.lastName}`
          : undefined,
        roomName: att.session?.room?.name,
        dateIso: att.session?.startTime || att.markedAt,
        status: att.status,
        validatedBy: "Validé Vie Scolaire / Admin",
      })),
    [data],
  );

  if (loading) {
    return <div className="py-12 text-center text-gray-500">Chargement de votre relevé de présences...</div>;
  }

  if (data && !data.accessGranted) {
    return (
      <div
        data-testid="locked-presences-notice"
        className="bg-white rounded-3xl border border-red-200 p-10 text-center space-y-3 shadow-sm"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-navy">Historique des Présences Verrouillé (F02.6)</h2>
        <p className="text-sm text-gray-600 max-w-lg mx-auto">
          Votre dossier administratif/financier nécessite une validation ou autorisation par l&apos;administration pour consulter vos émargements.
        </p>
      </div>
    );
  }

  const stats = data?.stats || { total: 0, present: 0, absent: 0, retard: 0, excuse: 0, presenceRate: 100 };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-navy flex items-center gap-2">
          <Award className="h-6 w-6 text-turquoise" />
          Mon Historique de Présences &amp; Assiduité
        </h1>
        <p className="text-sm text-gray-500 font-medium">
          Recherchez et filtrez vos émargements par matière, statut et date (validés par l&apos;établissement).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Taux d'Assiduité"
          value={`${stats.presenceRate}%`}
          subtitle={`${stats.total} séances pointées`}
          icon={Award}
          color="turquoise"
        />
        <StatCard
          title="Présences"
          value={stats.present}
          subtitle="Séances suivies"
          icon={CheckCircle2}
          color="navy"
        />
        <StatCard
          title="Retards"
          value={stats.retard}
          subtitle="Arrivées tardives"
          icon={Clock}
          color="orange"
        />
        <StatCard
          title="Absences"
          value={stats.absent + stats.excuse}
          subtitle={`${stats.absent} non justifiées • ${stats.excuse} excusées`}
          icon={UserX}
          color="purple"
        />
      </div>

      <div data-testid="student-presences-history">
        <AttendanceHistoryBrowser
          items={normalizedItems}
          showStudent={false}
          showTeacher={true}
          showClass={true}
          testIdPrefix="student-history"
        />
      </div>
    </div>
  );
}

export default function StudentPresencesPage() {
  return (
    <PlatformShell expectedRoles={["ETUDIANT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <StudentPresencesContent studentId={user.id} />}
    </PlatformShell>
  );
}
