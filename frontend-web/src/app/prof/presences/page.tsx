"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Calendar, CheckCircle2, ClipboardCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";
import AttendanceHistoryBrowser, {
  NormalizedAttendanceItem,
} from "@/components/platform/AttendanceHistoryBrowser";

function ProfPresencesContent({ teacherId }: { teacherId: string }) {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"teacher" | "students">("teacher");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<any>(`/scolarite/teachers/${encodeURIComponent(teacherId)}/attendance`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [teacherId]);

  const summary = data?.summary || { totalSessions: 0, present: 0, absent: 0, retard: 0, excuse: 0 };
  const sessions = useMemo(() => data?.sessions || [], [data]);

  const teacherSessionItems: NormalizedAttendanceItem[] = useMemo(
    () =>
      sessions.map((s: any) => {
        const atts = s.attendances || [];
        const p = atts.filter((a: any) => a.status === "PRESENT").length;
        return {
          id: s.id,
          sessionTitle: `${s.title} (${p}/${atts.length} élèves présents)`,
          subjectName: s.subject?.name,
          className: s.classGroup?.name,
          roomName: s.room?.name,
          dateIso: s.startTime,
          status: s.teacherPresence || "PRESENT",
          note: s.teacherPresenceNote,
          validatedBy: "Pointé Vie Scolaire / Admin",
        };
      }),
    [sessions],
  );

  const studentItems: NormalizedAttendanceItem[] = useMemo(
    () =>
      sessions.flatMap((s: any) =>
        (s.attendances || []).map((a: any) => ({
          id: a.id,
          sessionTitle: s.title,
          subjectName: s.subject?.name,
          className: s.classGroup?.name,
          studentName: a.student ? `${a.student.firstName} ${a.student.lastName}` : undefined,
          studentPseudo: a.student?.pseudo,
          roomName: s.room?.name,
          dateIso: s.startTime,
          status: a.status,
          validatedBy: "Émargement Séance",
        })),
      ),
    [sessions],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-turquoise" />
            Historique de Présences — Enseignant &amp; Élèves
          </h1>
          <p className="text-sm text-gray-500 font-medium">
            Filtrez votre historique d&apos;émargement professeur ainsi que les présences détaillées de vos élèves.
          </p>
        </div>
        <Link
          href="/admin/presences"
          className="inline-flex items-center gap-2 rounded-2xl bg-orange px-5 py-2.5 text-xs font-black text-white shadow-md hover:bg-orange-dark"
        >
          <ClipboardCheck className="h-4 w-4" /> Faire l&apos;appel d&apos;une séance
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Séances Suivies"
          value={summary.totalSessions}
          subtitle="Total des cours programmés"
          icon={Calendar}
          color="navy"
        />
        <StatCard
          title="Séances Assurées (Présent)"
          value={summary.present}
          subtitle="Validées Vie Scolaire / Admin"
          icon={CheckCircle2}
          color="turquoise"
        />
        <StatCard
          title="Retards / Absences Signalés"
          value={summary.retard + summary.absent + summary.excuse}
          subtitle={`${summary.retard} retards • ${summary.absent} abs. • ${summary.excuse} exc.`}
          icon={AlertTriangle}
          color="orange"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          data-testid="prof-tab-teacher"
          onClick={() => setTab("teacher")}
          className={`px-4 py-2 rounded-2xl text-xs font-black cursor-pointer ${
            tab === "teacher" ? "bg-navy text-white" : "bg-white border border-gray-200 text-navy"
          }`}
        >
          Mes Présences Prof ({teacherSessionItems.length})
        </button>
        <button
          type="button"
          data-testid="prof-tab-students"
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-2xl text-xs font-black cursor-pointer ${
            tab === "students" ? "bg-navy text-white" : "bg-white border border-gray-200 text-navy"
          }`}
        >
          Historique Élèves ({studentItems.length})
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Chargement de l&apos;historique...</div>
      ) : (
        <div data-testid="prof-presences-history">
          {tab === "teacher" ? (
            <AttendanceHistoryBrowser
              items={teacherSessionItems}
              showStudent={false}
              showTeacher={false}
              showClass={true}
              testIdPrefix="prof-teacher-history"
            />
          ) : (
            <AttendanceHistoryBrowser
              items={studentItems}
              showStudent={true}
              showTeacher={false}
              showClass={true}
              testIdPrefix="prof-students-history"
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function ProfPresencesPage() {
  return (
    <PlatformShell expectedRoles={["PROF", "DIRECTION", "SUPER_ADMIN", "ADMIN"]}>
      {({ user }) => <ProfPresencesContent teacherId={user.id} />}
    </PlatformShell>
  );
}
