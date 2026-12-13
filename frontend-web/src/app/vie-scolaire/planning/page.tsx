"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import WeeklyTimetable, { SessionDto } from "@/components/platform/WeeklyTimetable";

export default function VieScolairePlanningPage() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);

  useEffect(() => {
    apiFetch<SessionDto[]>("/scolarite/sessions").then(setSessions);
  }, []);

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {() => (
        <WeeklyTimetable
          title="Emploi du Temps Global — Consultation Vie Scolaire"
          subtitle="Visualisez l'ensemble des séances par salle et enseignant pour coordonner les appels et la discipline."
          sessions={sessions}
          isEditable={false}
        />
      )}
    </PlatformShell>
  );
}
