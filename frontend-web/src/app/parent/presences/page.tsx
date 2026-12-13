"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, Clock, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";
import AttendanceHistoryBrowser, {
  NormalizedAttendanceItem,
} from "@/components/platform/AttendanceHistoryBrowser";

function ParentPresencesContent({ parentId }: { parentId: string }) {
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
  const rawAttendances = activeChild?.attendances || [];

  const stats = useMemo(() => {
    const present = rawAttendances.filter((a: any) => a.status === "PRESENT").length;
    const absent = rawAttendances.filter((a: any) => a.status === "ABSENT").length;
    const retard = rawAttendances.filter((a: any) => a.status === "RETARD").length;
    const excuse = rawAttendances.filter((a: any) => a.status === "EXCUSE").length;
    const total = rawAttendances.length;
    const rate = total > 0 ? Math.round(((present + retard) / total) * 100) : 100;
    return { present, absent, retard, excuse, total, rate };
  }, [rawAttendances]);

  const normalizedItems: NormalizedAttendanceItem[] = useMemo(
    () =>
      rawAttendances.map((att: any) => ({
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
        validatedBy: "Accepté Vie Scolaire / Admin",
      })),
    [rawAttendances],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy flex items-center gap-2">
            <Award className="h-6 w-6 text-turquoise" />
            Présences &amp; Assiduité de mes Enfants
          </h1>
          <p className="text-sm text-gray-500 font-medium">
            Historique complet filtrable par matière, statut et période, validé par l&apos;établissement.
          </p>
        </div>

        {children.length > 0 && (
          <select
            data-testid="parent-presence-child-select"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-navy shadow-xs"
          >
            {children.map((c) => (
              <option key={c.student.id} value={c.student.id}>
                {c.student.firstName} {c.student.lastName} ({c.student.levelCode})
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Chargement des présences...</div>
      ) : !activeChild ? (
        <div className="bg-white rounded-3xl p-10 text-center text-gray-500 text-sm">
          Aucun enfant rattaché à votre compte.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Taux d'Assiduité"
              value={`${stats.rate}%`}
              subtitle={`${stats.total} séance(s) suivie(s)`}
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
              subtitle="Retards pointés"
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

          <AttendanceHistoryBrowser
            items={normalizedItems}
            showStudent={false}
            showTeacher={true}
            showClass={true}
            testIdPrefix="parent-history"
          />
        </>
      )}
    </div>
  );
}

export default function ParentPresencesPage() {
  return (
    <PlatformShell expectedRoles={["PARENT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <ParentPresencesContent parentId={user.id} />}
    </PlatformShell>
  );
}
