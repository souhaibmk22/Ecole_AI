"use client";

import React, { useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Video,
  User,
  Plus,
  Edit3,
  Trash2,
  X,
  MapPin,
  BookOpen,
} from "lucide-react";

export interface SessionDto {
  id: string;
  subjectId: string;
  classGroupId?: string | null;
  teacherId: string;
  roomId?: string | null;
  title: string;
  sessionFormat: string;
  mode: string;
  startTime: string;
  endTime: string;
  roomName?: string | null;
  status: string;
  isFlippedClassroom?: boolean;
  subject?: { id: string; name: string; levelCode: string };
  classGroup?: { id: string; name: string; levelCode: string } | null;
  teacher?: { id: string; firstName: string; lastName: string; pseudo: string };
  room?: { id: string; name: string; isVirtual: boolean } | null;
}

interface WeeklyTimetableProps {
  title?: string;
  subtitle?: string;
  sessions: SessionDto[];
  isEditable?: boolean;
  subjects?: any[];
  teachers?: any[];
  classes?: any[];
  rooms?: any[];
  onCreateSession?: (payload: any) => Promise<void>;
  onUpdateSession?: (id: string, payload: any) => Promise<void>;
  onDeleteSession?: (id: string) => Promise<void>;
}

function getSubjectTheme(subjectName = "") {
  const s = subjectName.toLowerCase();
  if (s.includes("math")) {
    return { bg: "bg-blue-50", border: "border-blue-300", text: "text-blue-950", badge: "bg-blue-100 text-blue-800" };
  }
  if (s.includes("phys") || s.includes("chim") || s.includes("scien")) {
    return { bg: "bg-emerald-50", border: "border-emerald-300", text: "text-emerald-950", badge: "bg-emerald-100 text-emerald-800" };
  }
  if (s.includes("python") || s.includes("info")) {
    return { bg: "bg-purple-50", border: "border-purple-300", text: "text-purple-950", badge: "bg-purple-100 text-purple-800" };
  }
  return { bg: "bg-amber-50", border: "border-amber-300", text: "text-amber-950", badge: "bg-amber-100 text-amber-800" };
}

export default function WeeklyTimetable({
  title = "Emploi du Temps Hebdomadaire",
  subtitle = "Organisation des séances (Présentiel, Hybride & En ligne)",
  sessions,
  isEditable = false,
  subjects = [],
  teachers = [],
  classes = [],
  rooms = [],
  onCreateSession,
  onUpdateSession,
  onDeleteSession,
}: WeeklyTimetableProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SessionDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    subjectId: "",
    classGroupId: "",
    teacherId: "",
    roomId: "",
    mode: "PRESENTIEL",
    sessionFormat: "COURS_TD",
    status: "SCHEDULED",
    date: "",
    startHour: "09:00",
    endHour: "11:00",
    isFlippedClassroom: false,
  });

  const weekDays = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    const diffToSunday = -day; // Semaine algérienne : Dimanche -> Samedi
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() + diffToSunday + weekOffset * 7);
    startOfWeek.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const openCreateModal = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setEditing(null);
    setFormError(null);
    setForm({
      title: "",
      subjectId: subjects[0]?.id || "",
      classGroupId: classes[0]?.id || "",
      teacherId: teachers[0]?.id || "",
      roomId: rooms[0]?.id || "",
      mode: "PRESENTIEL",
      sessionFormat: "COURS_TD",
      status: "SCHEDULED",
      date: tomorrow.toISOString().split("T")[0],
      startHour: "10:00",
      endHour: "12:00",
      isFlippedClassroom: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (s: SessionDto) => {
    const start = new Date(s.startTime);
    const end = new Date(s.endTime);
    const pad = (n: number) => String(n).padStart(2, "0");
    setEditing(s);
    setFormError(null);
    setForm({
      title: s.title,
      subjectId: s.subjectId,
      classGroupId: s.classGroupId || "",
      teacherId: s.teacherId,
      roomId: s.roomId || "",
      mode: s.mode,
      sessionFormat: s.sessionFormat,
      status: s.status || "SCHEDULED",
      date: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
      startHour: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      endHour: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
      isFlippedClassroom: Boolean(s.isFlippedClassroom),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      setSaving(true);
      const startTime = new Date(`${form.date}T${form.startHour}:00`).toISOString();
      const endTime = new Date(`${form.date}T${form.endHour}:00`).toISOString();
      const payload = {
        title: form.title,
        subjectId: form.subjectId,
        classGroupId: form.classGroupId || undefined,
        teacherId: form.teacherId,
        roomId: form.roomId || undefined,
        mode: form.mode,
        sessionFormat: form.sessionFormat,
        status: form.status,
        startTime,
        endTime,
        isFlippedClassroom: form.isFlippedClassroom,
      };
      if (editing && onUpdateSession) {
        await onUpdateSession(editing.id, payload);
      } else if (onCreateSession) {
        await onCreateSession(payload);
      }
      setModalOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Impossible d'enregistrer la séance");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-navy/10 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-navy/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-navy flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-blue-600" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-navy/60 font-medium mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-2 rounded-xl border border-navy/10 hover:bg-blue-vlight/60 cursor-pointer"
            title="Semaine précédente"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setWeekOffset(0)}
            className="px-3 py-1.5 rounded-xl border border-navy/10 text-xs font-bold hover:bg-blue-vlight/60 cursor-pointer"
          >
            Cette semaine
          </button>
          <button
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-2 rounded-xl border border-navy/10 hover:bg-blue-vlight/60 cursor-pointer"
            title="Semaine suivante"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {isEditable && onCreateSession && (
            <button
              data-testid="add-session-btn"
              onClick={openCreateModal}
              className="ml-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter une séance</span>
            </button>
          )}
        </div>
      </div>

      {/* Grille 7 jours */}
      <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-navy/10">
        {weekDays.map((dayDate) => {
          const dayStr = dayDate.toDateString();
          const daySessions = sessions.filter((s) => new Date(s.startTime).toDateString() === dayStr);
          const isToday = new Date().toDateString() === dayStr;

          return (
            <div key={dayStr} className={`min-h-[220px] p-3 ${isToday ? "bg-blue-50/40" : ""}`}>
              <div className="pb-2 mb-2 border-b border-navy/10 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-navy/70">
                  {dayDate.toLocaleDateString("fr-FR", { weekday: "short" })}
                </span>
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    isToday ? "bg-blue-600 text-white" : "text-navy/60"
                  }`}
                >
                  {dayDate.getDate()}/{dayDate.getMonth() + 1}
                </span>
              </div>

              <div className="space-y-2">
                {daySessions.length === 0 ? (
                  <p className="text-[11px] text-navy/30 italic text-center py-6">Aucune séance</p>
                ) : (
                  daySessions.map((s) => {
                    const theme = getSubjectTheme(s.subject?.name || s.title);
                    const start = new Date(s.startTime);
                    const end = new Date(s.endTime);
                    const timeLabel = `${start.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })} - ${end.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;

                    return (
                      <div
                        key={s.id}
                        data-testid={`session-card-${s.id}`}
                        className={`rounded-2xl border p-2.5 text-xs space-y-1.5 ${theme.bg} ${theme.border} ${theme.text}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${theme.badge}`}>
                            {s.mode}
                          </span>
                          <span className="text-[10px] font-mono font-bold flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" /> {timeLabel}
                          </span>
                        </div>
                        <div className="font-black leading-snug">{s.title}</div>
                        {s.teacher && (
                          <div className="text-[10px] opacity-80 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            Prof. {s.teacher.firstName} {s.teacher.lastName}
                          </div>
                        )}
                        {s.room && (
                          <div className="text-[10px] opacity-80 flex items-center gap-1">
                            {s.room.isVirtual ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                            {s.room.name}
                          </div>
                        )}
                        {s.isFlippedClassroom && (
                          <div className="text-[9px] font-bold text-teal-800 flex items-center gap-1">
                            <BookOpen className="w-3 h-3" /> Classe inversée
                          </div>
                        )}
                        {isEditable && (
                          <div className="pt-1.5 flex items-center justify-between gap-1 border-t border-black/10">
                            {onUpdateSession && (
                              <button
                                data-testid={`edit-session-${s.id}`}
                                onClick={() => openEditModal(s)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/80 hover:bg-white text-[10px] font-bold cursor-pointer"
                                title="Modifier horaire, prof ou salle"
                              >
                                <Edit3 className="w-3 h-3" /> Modifier
                              </button>
                            )}
                            {onDeleteSession && (
                              <button
                                data-testid={`delete-session-${s.id}`}
                                onClick={() => onDeleteSession(s.id)}
                                className="p-1 rounded hover:bg-rose-100 text-rose-700 cursor-pointer"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Création / Édition Séance (Direction & Admin) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-navy/10">
            <div className="flex items-center justify-between pb-3 border-b border-navy/10 mb-4">
              <h3 className="text-lg font-black text-navy">
                {editing ? "Modifier la séance (EDT)" : "Programmer une nouvelle séance"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-navy mb-1">Titre de la séance *</label>
                <input
                  data-testid="session-title-input"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex: Révision Fonctions Exponentielles (3AS)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-navy mb-1">Matière *</label>
                  <select
                    data-testid="session-subject-select"
                    value={form.subjectId}
                    onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-navy mb-1">Classe / Groupe</label>
                  <select
                    data-testid="session-class-select"
                    value={form.classGroupId}
                    onChange={(e) => setForm({ ...form, classGroupId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-navy mb-1">Enseignant *</label>
                  <select
                    data-testid="session-teacher-select"
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        Prof. {t.firstName} {t.lastName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-navy mb-1">Salle</label>
                  <select
                    data-testid="session-room-select"
                    value={form.roomId}
                    onChange={(e) => setForm({ ...form, roomId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-navy mb-1">Date *</label>
                  <input
                    data-testid="session-date-input"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-navy mb-1">Début *</label>
                  <input
                    data-testid="session-start-input"
                    type="time"
                    required
                    value={form.startHour}
                    onChange={(e) => setForm({ ...form, startHour: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-navy mb-1">Fin *</label>
                  <input
                    data-testid="session-end-input"
                    type="time"
                    required
                    value={form.endHour}
                    onChange={(e) => setForm({ ...form, endHour: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-center pt-1">
                <div>
                  <label className="block font-bold text-navy mb-1">Modalité</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="PRESENTIEL">Présentiel</option>
                    <option value="HYBRIDE">Hybride</option>
                    <option value="EN_LIGNE">En ligne (Jitsi)</option>
                  </select>
                </div>
                {editing && (
                  <div>
                    <label className="block font-bold text-navy mb-1">Statut</label>
                    <select
                      data-testid="session-status-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    >
                      <option value="SCHEDULED">Planifiée</option>
                      <option value="LIVE">En cours (LIVE)</option>
                      <option value="COMPLETED">Terminée</option>
                      <option value="CANCELLED">Annulée</option>
                    </select>
                  </div>
                )}
                <label className="flex items-center gap-2 pt-4 font-bold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFlippedClassroom}
                    onChange={(e) => setForm({ ...form, isFlippedClassroom: e.target.checked })}
                  />
                  <span>Mode Classe Inversée</span>
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-navy/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-navy cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  data-testid="submit-session-btn"
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Enregistrement..." : editing ? "Mettre à jour" : "Créer la séance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
