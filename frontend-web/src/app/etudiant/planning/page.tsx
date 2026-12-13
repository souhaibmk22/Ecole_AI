"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import WeeklyTimetable, { SessionDto } from "@/components/platform/WeeklyTimetable";

function StudentPlanningContent({ studentId }: { studentId: string }) {
  const [accessData, setAccessData] = useState<any>(null);
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<any>(`/enrollments/student/${encodeURIComponent(studentId)}/access`),
      apiFetch<SessionDto[]>(`/scolarite/sessions?studentId=${encodeURIComponent(studentId)}`),
    ])
      .then(([acc, sess]) => {
        setAccessData(acc);
        setSessions(sess);
      })
      .finally(() => setLoading(false));
  }, [studentId]);

  if (loading) {
    return <div className="py-12 text-center text-gray-500">Chargement de votre emploi du temps...</div>;
  }

  if (accessData && !accessData.accessGranted) {
    return (
      <div
        data-testid="locked-planning-notice"
        className="bg-white rounded-3xl border border-red-200 p-10 text-center space-y-3 shadow-sm"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-navy">Emploi du Temps Verrouillé ({accessData.accessStatus})</h2>
        <p className="text-sm text-gray-600 max-w-lg mx-auto">{accessData.reason}</p>
      </div>
    );
  }

  return (
    <WeeklyTimetable
      title="Mon Emploi du Temps — Élève"
      subtitle="Consultez vos séances de soutien scolaire et rejoignez vos classes en ligne Jitsi."
      sessions={sessions}
      isEditable={false}
    />
  );
}

export default function StudentPlanningPage() {
  return (
    <PlatformShell expectedRoles={["ETUDIANT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <StudentPlanningContent studentId={user.id} />}
    </PlatformShell>
  );
}
