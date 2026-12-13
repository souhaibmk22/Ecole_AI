"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  MapPin,
  Save,
  UserCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

const STATUS_CHOICES = ["PRESENT", "ABSENT", "RETARD", "EXCUSE"] as const;
type AttendanceStatusType = (typeof STATUS_CHOICES)[number];

export default function AdminPresencesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");

  // Teacher presence state
  const [teacherStatus, setTeacherStatus] = useState<AttendanceStatusType>("PRESENT");
  const [teacherNote, setTeacherNote] = useState<string>("");
  const [savingTeacher, setSavingTeacher] = useState(false);

  // Student attendance state
  const [attendances, setAttendances] = useState<any[]>([]);
  const [savingStudents, setSavingStudents] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<any[]>("/scolarite/classes"),
      apiFetch<any[]>("/scolarite/sessions"),
    ]).then(([cls, sess]) => {
      setClasses(cls);
      setSessions(sess);
      if (sess.length > 0) {
        setSelectedSessionId(sess[0].id);
      }
    });
  }, []);

  const filteredSessions = useMemo(() => {
    if (!selectedClassId) return sessions;
    return sessions.filter((s) => s.classGroupId === selectedClassId);
  }, [sessions, selectedClassId]);

  useEffect(() => {
    if (filteredSessions.length === 0) {
      setSelectedSessionId("");
      return;
    }
    if (!filteredSessions.some((s) => s.id === selectedSessionId)) {
      setSelectedSessionId(filteredSessions[0].id);
    }
  }, [filteredSessions, selectedSessionId]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId],
  );

  useEffect(() => {
    if (!selectedSessionId) {
      setAttendances([]);
      return;
    }
    setSavedMsg("");
    apiFetch<any[]>(`/scolarite/sessions/${selectedSessionId}/attendance`).then(setAttendances);
  }, [selectedSessionId]);

  useEffect(() => {
    if (activeSession) {
      setTeacherStatus((activeSession.teacherPresence as AttendanceStatusType) || "PRESENT");
      setTeacherNote(activeSession.teacherPresenceNote || "");
    }
  }, [activeSession]);

  const updateRowStatus = (studentId: string, status: AttendanceStatusType) => {
    setAttendances((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status } : row)),
    );
  };

  const markAllStudents = (status: AttendanceStatusType) => {
    setAttendances((prev) => prev.map((row) => ({ ...row, status })));
  };

  const handleSaveTeacher = async (actorId: string) => {
    if (!selectedSessionId) return;
    setSavingTeacher(true);
    setSavedMsg("");
    try {
      const updatedSession = await apiFetch<any>(
        `/scolarite/sessions/${selectedSessionId}/teacher-presence`,
        {
          method: "POST",
          body: JSON.stringify({
            status: teacherStatus,
            note: teacherNote,
            actorId,
          }),
        },
      );
      setSessions((prev) => prev.map((s) => (s.id === updatedSession.id ? updatedSession : s)));
      setSavedMsg("Présence du professeur enregistrée (alerte envoyée à la Direction si absence/retard).");
    } finally {
      setSavingTeacher(false);
    }
  };

  const handleSaveStudents = async (actorId: string) => {
    if (!selectedSessionId) return;
    setSavingStudents(true);
    setSavedMsg("");
    try {
      const updated = await apiFetch<any[]>(`/scolarite/sessions/${selectedSessionId}/attendance`, {
        method: "POST",
        body: JSON.stringify({
          actorId,
          records: attendances.map((a) => ({ studentId: a.studentId, status: a.status })),
        }),
      });
      setAttendances(updated);
      setSavedMsg("Feuille d'appel des élèves enregistrée avec succès.");
    } finally {
      setSavingStudents(false);
    }
  };

  const counts = useMemo(() => {
    return {
      PRESENT: attendances.filter((a) => a.status === "PRESENT").length,
      ABSENT: attendances.filter((a) => a.status === "ABSENT").length,
      RETARD: attendances.filter((a) => a.status === "RETARD").length,
      EXCUSE: attendances.filter((a) => a.status === "EXCUSE").length,
    };
  }, [attendances]);

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN", "PROF"]}>
      {({ user }) => (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-black text-navy flex items-center gap-2">
              <ClipboardCheck className="h-6 w-6 text-turquoise" />
              Appel Élèves &amp; Présence Professeurs (Vie Scolaire)
            </h1>
            <p className="text-sm text-gray-500 font-medium">
              1. Choisissez une classe • 2. Sélectionnez la séance • 3. Pointez le professeur et les élèves autorisés (F02.6).
            </p>
          </div>

          {/* Barre de sélection hiérarchique : Classe -> Séance */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1.5">
                1. Filtrer par Classe / Groupe
              </label>
              <select
                data-testid="presence-class-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-navy"
              >
                <option value="">Toutes les classes ({sessions.length} séances)</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.levelCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1.5">
                2. Choisir la Séance
              </label>
              <select
                data-testid="presence-session-select"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-navy"
              >
                {filteredSessions.length === 0 ? (
                  <option value="">Aucune séance pour cette classe</option>
                ) : (
                  filteredSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — {new Date(s.startTime).toLocaleDateString("fr-DZ")}{" "}
                      {new Date(s.startTime).toLocaleTimeString("fr-DZ", { hour: "2-digit", minute: "2-digit" })}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {savedMsg && (
            <div
              data-testid="presence-saved-banner"
              className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedMsg}
            </div>
          )}

          {activeSession && (
            <>
              {/* Infos de la séance + Émargement Enseignant */}
              <div
                data-testid="teacher-presence-card"
                className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <span className="inline-block rounded-full bg-blue-vlight text-orange px-3 py-0.5 text-[10px] font-black uppercase">
                      {activeSession.subject?.name || "Cours"} • {activeSession.classGroup?.name || "Groupe libre"}
                    </span>
                    <h2 className="text-lg font-black text-navy mt-1">{activeSession.title}</h2>
                    <div className="flex flex-wrap gap-4 text-xs text-gray-500 mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-turquoise" />
                        {new Date(activeSession.startTime).toLocaleDateString("fr-DZ")} •{" "}
                        {new Date(activeSession.startTime).toLocaleTimeString("fr-DZ", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        –{" "}
                        {new Date(activeSession.endTime).toLocaleTimeString("fr-DZ", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {activeSession.room && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-orange" />
                          {activeSession.room.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-navy bg-gray-50 rounded-2xl px-4 py-2.5 border border-gray-100">
                    Enseignant :{" "}
                    <span className="text-orange">
                      Prof. {activeSession.teacher?.firstName} {activeSession.teacher?.lastName}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-black text-navy flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-orange" /> Présence de l&apos;Enseignant
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STATUS_CHOICES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          data-testid={`teacher-status-${st}`}
                          onClick={() => setTeacherStatus(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                            teacherStatus === st
                              ? st === "PRESENT"
                                ? "bg-emerald-600 text-white"
                                : st === "ABSENT"
                                ? "bg-red-600 text-white"
                                : "bg-amber-500 text-white"
                              : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 flex-1 max-w-lg">
                    <input
                      data-testid="teacher-note-input"
                      type="text"
                      value={teacherNote}
                      onChange={(e) => setTeacherNote(e.target.value)}
                      placeholder="Motif / Remarque (ex: Retard 10 min, Remplacement...)"
                      className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold"
                    />
                    <button
                      data-testid="save-teacher-presence-btn"
                      type="button"
                      disabled={savingTeacher}
                      onClick={() => handleSaveTeacher(user.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy text-white px-4 py-2 text-xs font-black hover:opacity-90 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5 text-turquoise" />
                      {savingTeacher ? "..." : "Valider Prof"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Feuille d'appel des Élèves */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-navy flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-turquoise" />
                      Appel des Élèves ({attendances.length})
                    </h2>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-[11px] font-bold">
                      <span className="rounded-lg bg-emerald-50 text-emerald-800 px-2.5 py-0.5">
                        Présents : {counts.PRESENT}
                      </span>
                      <span className="rounded-lg bg-red-50 text-red-800 px-2.5 py-0.5">
                        Absents : {counts.ABSENT}
                      </span>
                      <span className="rounded-lg bg-amber-50 text-amber-800 px-2.5 py-0.5">
                        Retards : {counts.RETARD}
                      </span>
                      <span className="rounded-lg bg-slate-100 text-slate-700 px-2.5 py-0.5">
                        Excusés : {counts.EXCUSE}
                      </span>
                    </div>
                  </div>

                  {attendances.length > 0 && (
                    <button
                      data-testid="mark-all-present-btn"
                      type="button"
                      onClick={() => markAllStudents("PRESENT")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 text-xs font-black hover:bg-emerald-100 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" /> Marquer tous Présents
                    </button>
                  )}
                </div>

                {attendances.length === 0 ? (
                  <div className="py-10 text-center text-sm text-gray-500">
                    Aucun élève autorisé (F02.6) rattaché à cette classe/séance pour le moment.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {attendances.map((row) => (
                      <div
                        key={row.id}
                        data-testid={`attendance-row-${row.student?.pseudo}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 px-4 py-3"
                      >
                        <div>
                          <div className="font-bold text-navy">
                            {row.student?.firstName} {row.student?.lastName}
                          </div>
                          <div className="text-xs text-gray-500">
                            @{row.student?.pseudo} • {row.student?.levelCode || "N/A"}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {STATUS_CHOICES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              data-testid={`student-status-${row.student?.pseudo}-${st}`}
                              onClick={() => updateRowStatus(row.studentId, st)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                row.status === st
                                  ? st === "PRESENT"
                                    ? "bg-emerald-600 text-white"
                                    : st === "ABSENT"
                                    ? "bg-red-600 text-white"
                                    : "bg-amber-500 text-white"
                                  : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}

                    <div className="pt-4 flex justify-end">
                      <button
                        data-testid="save-student-attendance-btn"
                        onClick={() => handleSaveStudents(user.id)}
                        disabled={savingStudents}
                        className="inline-flex items-center gap-2 rounded-2xl bg-orange text-white px-6 py-3 text-sm font-black hover:bg-orange-dark cursor-pointer"
                      >
                        <Save className="h-4 w-4" />
                        {savingStudents ? "Enregistrement..." : "Enregistrer l'appel élèves"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
