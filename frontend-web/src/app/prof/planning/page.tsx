"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import WeeklyTimetable, { SessionDto } from "@/components/platform/WeeklyTimetable";

function ProfPlanningContent({ teacherId }: { teacherId: string }) {
  const [sessions, setSessions] = useState<SessionDto[]>([]);

  useEffect(() => {
    apiFetch<SessionDto[]>(`/scolarite/sessions?teacherId=${encodeURIComponent(teacherId)}`).then(setSessions);
  }, [teacherId]);

  return (
    <WeeklyTimetable
      title="Mon Emploi du Temps — Enseignant"
      subtitle="Calendrier hebdomadaire officiel de vos séances planifiées par la Direction."
      sessions={sessions}
      isEditable={false}
    />
  );
}

export default function ProfPlanningPage() {
  return (
    <PlatformShell expectedRoles={["PROF", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <ProfPlanningContent teacherId={user.id} />}
    </PlatformShell>
  );
}
