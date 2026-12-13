"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Building2,
  Edit3,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teacherSubjects, setTeacherSubjects] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create/Edit Class state
  const [name, setName] = useState("");
  const [levelCode, setLevelCode] = useState("3AS");
  const [trainingType, setTrainingType] = useState("SOUTIEN");
  const [maxCapacity, setMaxCapacity] = useState(20);
  const [submitting, setSubmitting] = useState(false);
  const [editingClass, setEditingClass] = useState<any | null>(null);

  // Members modal state
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  const [memberStudentId, setMemberStudentId] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);

  // Teacher-Subject assign state
  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [assignSubjectId, setAssignSubjectId] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [cls, rms, profs, studs, lvls, subs, ts] = await Promise.all([
        apiFetch<any[]>("/scolarite/classes"),
        apiFetch<any[]>("/scolarite/rooms"),
        apiFetch<any[]>("/users?role=PROF"),
        apiFetch<any[]>("/users?role=ETUDIANT"),
        apiFetch<any[]>("/catalogue/levels"),
        apiFetch<any[]>("/catalogue/subjects"),
        apiFetch<any[]>("/scolarite/teacher-subjects"),
      ]);
      setClasses(cls);
      setRooms(rms);
      setTeachers(profs);
      setStudents(studs);
      setLevels(lvls);
      setSubjects(subs);
      setTeacherSubjects(ts);
      if (lvls.length > 0 && !lvls.some((l) => l.code === levelCode)) {
        setLevelCode(lvls[0].code);
      }
      if (profs.length > 0 && !assignTeacherId) setAssignTeacherId(profs[0].id);
      if (subs.length > 0 && !assignSubjectId) setAssignSubjectId(subs[0].id);
      if (studs.length > 0 && !memberStudentId) setMemberStudentId(studs[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openMembers = async (classId: string) => {
    setErrorMsg(null);
    const details = await apiFetch<any>(`/scolarite/classes/${classId}/members`);
    setSelectedClass(details);
  };

  const handleSaveClass = async (e: React.FormEvent, actorId: string) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingClass) {
        await apiFetch(`/scolarite/classes/${editingClass.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: name.trim(),
            levelCode,
            trainingType,
            maxCapacity: Number(maxCapacity) || 20,
            actorId,
          }),
        });
        setEditingClass(null);
      } else {
        await apiFetch("/scolarite/classes", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            levelCode,
            trainingType,
            maxCapacity: Number(maxCapacity) || 20,
            actorId,
          }),
        });
      }
      setName("");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || "Erreur lors de l'enregistrement de la classe.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEditClass = (cls: any) => {
    setEditingClass(cls);
    setName(cls.name);
    setLevelCode(cls.levelCode);
    setTrainingType(cls.trainingType || "SOUTIEN");
    setMaxCapacity(cls.maxCapacity || 20);
  };

  const cancelEditClass = () => {
    setEditingClass(null);
    setName("");
    setMaxCapacity(20);
  };

  const handleDelete = async (id: string, actorId: string) => {
    await apiFetch(`/scolarite/classes/${id}?actorId=${encodeURIComponent(actorId)}`, {
      method: "DELETE",
    });
    if (selectedClass?.id === id) setSelectedClass(null);
    await loadData();
  };

  const handleAddMember = async (actorId: string) => {
    if (!selectedClass || !memberStudentId) return;
    setMemberBusy(true);
    setErrorMsg(null);
    try {
      const updated = await apiFetch<any>(`/scolarite/classes/${selectedClass.id}/members`, {
        method: "POST",
        body: JSON.stringify({ studentId: memberStudentId, actorId }),
      });
      setSelectedClass(updated);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || "Impossible d'ajouter cet élève.");
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRemoveMember = async (studentId: string, actorId: string) => {
    if (!selectedClass) return;
    setMemberBusy(true);
    try {
      const updated = await apiFetch<any>(
        `/scolarite/classes/${selectedClass.id}/members/${studentId}?actorId=${encodeURIComponent(actorId)}`,
        { method: "DELETE" },
      );
      setSelectedClass(updated);
      await loadData();
    } finally {
      setMemberBusy(false);
    }
  };

  const handleAssignTeacher = async (actorId: string) => {
    if (!assignTeacherId || !assignSubjectId) return;
    await apiFetch("/scolarite/teacher-subjects", {
      method: "POST",
      body: JSON.stringify({ teacherId: assignTeacherId, subjectId: assignSubjectId, actorId }),
    });
    await loadData();
  };

  const handleRemoveTeacherSubject = async (id: string, actorId: string) => {
    await apiFetch(`/scolarite/teacher-subjects/${id}?actorId=${encodeURIComponent(actorId)}`, {
      method: "DELETE",
    });
    await loadData();
  };

  return (
    <PlatformShell expectedRoles={["ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => (
        <div className="space-y-8">
          <div>
            <h1 className="text-2xl font-black text-navy flex items-center gap-2">
              <Users className="h-6 w-6 text-turquoise" />
              Gestion des Classes, Membres &amp; Affectations
            </h1>
            <p className="text-sm text-gray-500 font-medium">
              Créez ou modifiez les groupes, ajoutez/retirez manuellement des élèves et gérez les affectations professeurs.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Formulaire création / modification de classe */}
          <form
            onSubmit={(e) => handleSaveClass(e, user.id)}
            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-4 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1">
                {editingClass ? "Modifier le nom du groupe" : "Nom du nouveau groupe"}
              </label>
              <input
                data-testid="class-name-input"
                type="text"
                required
                placeholder="Ex: Groupe 3AS BAC - Maths B"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Niveau
              </label>
              <select
                value={levelCode}
                onChange={(e) => setLevelCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold"
              >
                {levels.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.code} — {l.labelFr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Type
              </label>
              <select
                value={trainingType}
                onChange={(e) => setTrainingType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold"
              >
                <option value="SOUTIEN">Soutien</option>
                <option value="INITIALE">Initiale</option>
                <option value="CONTINUE">Continue</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Capacité max
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold"
              />
            </div>
            <div className="flex gap-2">
              <button
                data-testid="save-class-btn"
                type="submit"
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange text-white px-4 py-2.5 text-sm font-black hover:bg-orange-dark cursor-pointer"
              >
                <Plus className="h-4 w-4" /> {editingClass ? "Mettre à jour" : "Créer"}
              </button>
              {editingClass && (
                <button
                  type="button"
                  onClick={cancelEditClass}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold cursor-pointer"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>

          {loading ? (
            <div className="py-10 text-center text-gray-500">Chargement...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <h2 className="text-lg font-black text-navy">Groupes Ouverts ({classes.length})</h2>
                {classes.map((cls) => (
                  <div
                    key={cls.id}
                    data-testid={`class-card-${cls.id}`}
                    className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-navy">{cls.name}</span>
                        <span className="rounded-lg bg-blue-vlight text-orange px-2 py-0.5 text-[11px] font-bold">
                          {cls.levelCode}
                        </span>
                        <span className="rounded-lg bg-gray-100 text-gray-600 px-2 py-0.5 text-[10px] font-bold">
                          {cls.trainingType}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Capacité : <strong>{cls._count?.enrollments ?? 0}/{cls.maxCapacity}</strong> élèves • Séances :{" "}
                        <strong>{cls._count?.liveSessions ?? 0}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        data-testid={`manage-members-${cls.id}`}
                        onClick={() => openMembers(cls.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-turquoise/10 text-teal-dark px-3 py-2 text-xs font-black hover:bg-turquoise/20 cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> Membres ({cls._count?.enrollments ?? 0})
                      </button>
                      <button
                        data-testid={`edit-class-${cls.id}`}
                        onClick={() => startEditClass(cls)}
                        className="p-2 rounded-xl bg-blue-vlight text-navy hover:bg-blue-100 cursor-pointer"
                        title="Modifier la classe"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cls.id, user.id)}
                        className="p-2 rounded-xl text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Supprimer la classe"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-6">
                {/* Affectations Enseignants <-> Matières */}
                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-navy flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-orange" /> Affecter Professeur ↔ Matière
                  </h3>
                  <div className="space-y-2 text-xs">
                    <select
                      value={assignTeacherId}
                      onChange={(e) => setAssignTeacherId(e.target.value)}
                      className="w-full rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 font-semibold"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          Prof. {t.firstName} {t.lastName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={assignSubjectId}
                      onChange={(e) => setAssignSubjectId(e.target.value)}
                      className="w-full rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 font-semibold"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.levelCode})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAssignTeacher(user.id)}
                      className="w-full rounded-xl bg-navy text-white py-2 font-black hover:opacity-90 cursor-pointer"
                    >
                      + Affecter la matière
                    </button>
                  </div>

                  <div className="pt-2 border-t border-gray-100 space-y-1.5 max-h-48 overflow-y-auto">
                    {teacherSubjects.map((ts) => (
                      <div key={ts.id} className="rounded-xl bg-gray-50 px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-navy truncate">
                            {ts.teacher?.firstName} {ts.teacher?.lastName}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">{ts.subject?.name}</div>
                        </div>
                        <button
                          onClick={() => handleRemoveTeacherSubject(ts.id, user.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Retirer l'affectation"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Salles */}
                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-navy flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-turquoise" /> Salles du Campus ({rooms.length})
                  </h3>
                  {rooms.map((r) => (
                    <div key={r.id} className="rounded-xl bg-gray-50 px-3 py-2 text-xs flex justify-between">
                      <span className="font-bold text-navy">{r.name}</span>
                      <span className="text-gray-500">
                        {r.isVirtual ? "Visio Jitsi" : `${r.capacity} pl.`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Modal Gestion manuelle des membres de classe */}
          {selectedClass && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-navy/10 max-h-[90vh] flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                  <div>
                    <h3 className="text-lg font-black text-navy">{selectedClass.name}</h3>
                    <p className="text-xs text-gray-500">
                      Membres inscrits : {selectedClass.enrollments?.length || 0} / {selectedClass.maxCapacity} places
                    </p>
                  </div>
                  <button
                    data-testid="close-members-modal"
                    onClick={() => setSelectedClass(null)}
                    className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex gap-2 mb-4">
                  <select
                    data-testid="add-member-select"
                    value={memberStudentId}
                    onChange={(e) => setMemberStudentId(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-navy"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstName} {s.lastName} (@{s.pseudo} • {s.levelCode || "N/A"})
                      </option>
                    ))}
                  </select>
                  <button
                    data-testid="add-member-btn"
                    type="button"
                    disabled={memberBusy}
                    onClick={() => handleAddMember(user.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange px-4 py-2 text-xs font-black text-white hover:bg-orange-dark cursor-pointer disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" /> Ajouter élève
                  </button>
                </div>

                <div className="overflow-y-auto space-y-2 pr-1">
                  {(selectedClass.enrollments || []).length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      Aucun élève rattaché à cette classe pour le moment.
                    </div>
                  ) : (
                    selectedClass.enrollments.map((enr: any) => {
                      const allowed =
                        enr.accessStatus === "VALIDE_AUTORISE" || enr.accessStatus === "NON_VALIDE_AUTORISE";
                      return (
                        <div
                          key={enr.id}
                          data-testid={`class-member-${enr.student?.pseudo}`}
                          className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-black text-navy">
                              {enr.student?.firstName} {enr.student?.lastName}{" "}
                              <span className="font-mono text-gray-500 font-normal">@{enr.student?.pseudo}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                                  allowed ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                                }`}
                              >
                                {allowed ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                                {enr.accessStatus}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">{enr.reference}</span>
                            </div>
                          </div>

                          <button
                            data-testid={`remove-member-${enr.student?.pseudo}`}
                            disabled={memberBusy}
                            onClick={() => handleRemoveMember(enr.student.id, user.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 px-3 py-1.5 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" /> Retirer
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
