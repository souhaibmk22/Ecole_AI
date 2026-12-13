"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import WeeklyTimetable, { SessionDto } from "@/components/platform/WeeklyTimetable";

function ParentPlanningContent({ parentId }: { parentId: string }) {
  const [children, setChildren] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [sessions, setSessions] = useState<SessionDto[]>([]);

  useEffect(() => {
    apiFetch<any[]>(`/users/parent/${encodeURIComponent(parentId)}/children`).then((list) => {
      setChildren(list);
      if (list.length > 0) setSelectedStudentId(list[0].student.id);
    });
  }, [parentId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    apiFetch<SessionDto[]>(`/scolarite/sessions?studentId=${encodeURIComponent(selectedStudentId)}`).then(setSessions);
  }, [selectedStudentId]);

  return (
    <div className="space-y-6">
      {children.length > 1 && (
        <div className="flex justify-end">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-navy"
          >
            {children.map((c) => (
              <option key={c.student.id} value={c.student.id}>
                {c.student.firstName} {c.student.lastName}
              </option>
            ))}
          </select>
        </div>
      )}

      <WeeklyTimetable
        title="Emploi du Temps de mon Enfant"
        subtitle="Visualisez en temps réel les séances programmées et les salles ou classes visio."
        sessions={sessions}
        isEditable={false}
      />
    </div>
  );
}

export default function ParentPlanningPage() {
  return (
    <PlatformShell expectedRoles={["PARENT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => <ParentPlanningContent parentId={user.id} />}
    </PlatformShell>
  );
}
