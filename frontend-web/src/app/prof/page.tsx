"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Calendar, CheckCircle2, ClipboardCheck, Clock, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import StatCard from "@/components/platform/StatCard";
import { SessionDto } from "@/components/platform/WeeklyTimetable";

function ProfContent({ teacherId, firstName }: { teacherId: string; firstName: string }) {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [teacherSubjects, setTeacherSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<SessionDto[]>(`/scolarite/sessions?teacherId=${encodeURIComponent(teacherId)}`),
      apiFetch<any[]>(`/scolarite/teacher-subjects?teacherId=${encodeURIComponent(teacherId)}`).catch(() => []),
    ])
      .then(([sess, ts]) => {
        setSessions(sess);
        setTeacherSubjects(ts);
      })
      .finally(() => setLoading(false));
  }, [teacherId]);

  const upcomingSessions = sessions.filter((s) => new Date(s.endTime) >= new Date());

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Bonjour, Pr. {firstName}
          </h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Retrouvez vos matières affectées, vos prochaines séances et l&apos;émargement de vos groupes.
          </p>
        </div>
        <Link
          href="/prof/planning"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-orange text-white font-black text-sm shadow-lg shadow-orange/20 hover:bg-orange-dark"
        >
          <Calendar className="h-4 w-4" /> Mon Emploi du Temps
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Séances Planifiées"
          value={sessions.length}
          subtitle={`${upcomingSessions.length} à venir`}
          icon={Calendar}
          color="orange"
        />
        <StatCard
          title="Matières Enseignées"
          value={teacherSubjects.length || new Set(sessions.map((s) => s.subjectId)).size}
          subtitle="Affectations académiques"
          icon={BookOpen}
          color="turquoise"
        />
        <StatCard
          title="Groupes Actifs"
          value={new Set(sessions.map((s) => s.classGroupId).filter(Boolean)).size}
          subtitle="Présentiel & Visio Jitsi"
          icon={Users}
          color="navy"
        />
      </div>

      {teacherSubjects.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <h2 className="text-lg font-black text-navy mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-turquoise" /> Mes Affectations Pédagogiques
          </h2>
          <div className="flex flex-wrap gap-3">
            {teacherSubjects.map((ts) => (
              <div
                key={ts.id}
                className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-2.5 text-xs font-bold text-navy flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>{ts.subject?.name}</span>
                {ts.level && (
                  <span className="rounded bg-blue-vlight text-orange px-2 py-0.5 text-[10px]">
                    {ts.level.code}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange" /> Mes Séances de Soutien
          </h2>
          <Link href="/admin/presences" className="text-xs font-bold text-turquoise hover:underline flex items-center gap-1">
            <ClipboardCheck className="h-4 w-4" /> Faire l&apos;appel
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center text-gray-500">Chargement de vos séances...</div>
        ) : sessions.length === 0 ? (
          <div className="py-10 text-center text-gray-500 text-sm">
            Aucune séance planifiée pour votre compte pour le moment.
          </div>
        ) : (
          <div data-testid="prof-sessions-list" className="grid gap-4 md:grid-cols-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-blue-vlight text-orange px-2.5 py-0.5 text-[11px] font-black">
                      {s.subject?.name || "Cours"}
                    </span>
                    <span className="text-[11px] font-bold text-gray-500 uppercase">{s.mode}</span>
                  </div>
                  <h3 className="text-base font-black text-navy mt-2">{s.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {s.classGroup?.name || "Groupe libre"} • {s.room?.name || s.roomName || "Salle à confirmer"}
                  </p>
                </div>
                <div className="text-xs font-bold text-gray-600 pt-2 border-t border-gray-200/70 flex items-center justify-between">
                  <span>{new Date(s.startTime).toLocaleDateString("fr-DZ")}</span>
                  <span>
                    {new Date(s.startTime).toLocaleTimeString("fr-DZ", { hour: "2-digit", minute: "2-digit" })} –{" "}
                    {new Date(s.endTime).toLocaleTimeString("fr-DZ", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProfDashboardPage() {
  return (
    <PlatformShell expectedRoles={["PROF", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <ProfContent teacherId={user.id} firstName={user.firstName} />}
    </PlatformShell>
  );
}
