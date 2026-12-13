"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import WeeklyTimetable, { SessionDto } from "@/components/platform/WeeklyTimetable";

export default function AdminPlanningPage() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [filterClassId, setFilterClassId] = useState<string>("");
  const [filterTeacherId, setFilterTeacherId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterClassId) qs.set("classGroupId", filterClassId);
      if (filterTeacherId) qs.set("teacherId", filterTeacherId);
      const query = qs.toString() ? `?${qs.toString()}` : "";

      const [sessList, subjList, profList, classList, roomList] = await Promise.all([
        apiFetch<SessionDto[]>(`/scolarite/sessions${query}`),
        apiFetch<any[]>("/catalogue/subjects"),
        apiFetch<any[]>("/users?role=PROF"),
        apiFetch<any[]>("/scolarite/classes"),
        apiFetch<any[]>("/scolarite/rooms"),
      ]);
      setSessions(sessList);
      setSubjects(subjList);
      setTeachers(profList);
      setClasses(classList);
      setRooms(roomList);
    } finally {
      setLoading(false);
    }
  }, [filterClassId, filterTeacherId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <PlatformShell expectedRoles={["DIRECTION", "ADMIN", "SUPER_ADMIN"]}>
      {({ user }) => (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filtrer par classe"
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-navy"
              >
                <option value="">Toutes les classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.levelCode})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrer par enseignant"
                value={filterTeacherId}
                onChange={(e) => setFilterTeacherId(e.target.value)}
                className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-navy"
              >
                <option value="">Tous les enseignants</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.firstName} {t.lastName}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold hover:bg-gray-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
            </button>
          </div>

          <WeeklyTimetable
            title="Emploi du Temps Global — Direction & Administration"
            subtitle="Planifiez, modifiez ou supprimez les séances (présentiel & visio Jitsi) avec détection de conflits salle/enseignant."
            sessions={sessions}
            isEditable={true}
            subjects={subjects}
            teachers={teachers}
            classes={classes}
            rooms={rooms}
            onCreateSession={async (payload) => {
              await apiFetch("/scolarite/sessions", {
                method: "POST",
                body: JSON.stringify({ ...payload, actorId: user.id }),
              });
              await loadAll();
            }}
            onUpdateSession={async (id, payload) => {
              await apiFetch(`/scolarite/sessions/${id}`, {
                method: "PATCH",
                body: JSON.stringify({ ...payload, actorId: user.id }),
              });
              await loadAll();
            }}
            onDeleteSession={async (id) => {
              await apiFetch(`/scolarite/sessions/${id}?actorId=${encodeURIComponent(user.id)}`, {
                method: "DELETE",
              });
              await loadAll();
            }}
          />
        </div>
      )}
    </PlatformShell>
  );
}
