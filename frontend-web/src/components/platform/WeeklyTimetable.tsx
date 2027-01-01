"use client";

import React, { useState, useMemo, useEffect } from "react";
import { gatewayFetch } from "@/lib/api";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Video,
  User,
  GraduationCap,
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  Play,
  Sparkles,
  Layers,
  BookOpen,
} from "lucide-react";
import { LiveSession, ClassItem, Profile, SubjectItem, Role } from "@/lib/types";

interface WeeklyTimetableProps {
  title?: string;
  subtitle?: string;
  sessions: LiveSession[];
  role: Role;
  isEditable?: boolean;
  onAddSession?: (session: Partial<LiveSession>) => void;
  onUpdateSession?: (session: LiveSession) => void;
  onDeleteSession?: (sessionId: string) => void;
  onJoinSession?: (session: LiveSession) => void;
  onWatchReplay?: (session: LiveSession) => void;
  availableClasses?: ClassItem[];
  availableTeachers?: Profile[];
  availableSubjects?: SubjectItem[];
  // Filtres optionnels passés par le parent
  selectedClassId?: string;
  onSelectClassId?: (classId: string) => void;
  selectedTeacherId?: string;
  onSelectTeacherId?: (teacherId: string) => void;
  hideHeaderCreateButton?: boolean;
}

// Couleurs thématiques par matière (inspiré de la maquette Figma SoutienPlus)
function getSubjectTheme(subjectName: string = "") {
  const s = subjectName.toLowerCase();
  if (s.includes("math")) {
    return {
      bg: "bg-blue-100/90",
      border: "border-blue-300/80",
      text: "text-blue-900",
      accent: "bg-blue-600",
      badge: "bg-blue-200/70 text-blue-800",
    };
  }
  if (s.includes("franc") || s.includes("lettre") || s.includes("expression")) {
    return {
      bg: "bg-rose-100/90",
      border: "border-rose-300/80",
      text: "text-rose-900",
      accent: "bg-rose-600",
      badge: "bg-rose-200/70 text-rose-800",
    };
  }
  if (s.includes("phys") || s.includes("chim") || s.includes("scien")) {
    return {
      bg: "bg-emerald-100/90",
      border: "border-emerald-300/80",
      text: "text-emerald-900",
      accent: "bg-emerald-600",
      badge: "bg-emerald-200/70 text-emerald-800",
    };
  }
  if (s.includes("angl") || s.includes("espagnol") || s.includes("lang")) {
    return {
      bg: "bg-amber-100/90",
      border: "border-amber-300/80",
      text: "text-amber-900",
      accent: "bg-amber-600",
      badge: "bg-amber-200/70 text-amber-800",
    };
  }
  if (s.includes("hist") || s.includes("géo") || s.includes("philo")) {
    return {
      bg: "bg-purple-100/90",
      border: "border-purple-300/80",
      text: "text-purple-900",
      accent: "bg-purple-600",
      badge: "bg-purple-200/70 text-purple-800",
    };
  }
  return {
    bg: "bg-teal-100/90",
    border: "border-teal-300/80",
    text: "text-teal-900",
    accent: "bg-teal-600",
    badge: "bg-teal-200/70 text-teal-800",
  };
}

// Jours de la semaine (semaine algérienne : Dimanche → Samedi)
const DAYS = [
  { key: 0, short: "Dim", label: "Dimanche" },
  { key: 1, short: "Lun", label: "Lundi" },
  { key: 2, short: "Mar", label: "Mardi" },
  { key: 3, short: "Mer", label: "Mercredi" },
  { key: 4, short: "Jeu", label: "Jeudi" },
  { key: 5, short: "Ven", label: "Vendredi" },
  { key: 6, short: "Sam", label: "Samedi" },
];

// Heures de la grille (inclut les matinées 08h-13h et les après-midis/soirs 14h-20h)
const ROW_HEIGHT = 76;
const FIRST_HOUR = 8;
const LAST_HOUR = 21; // fin de la dernière ligne (20h00 -> 21h00)

const TIME_SLOTS = [
  { hour: 8, label: "08h00" },
  { hour: 9, label: "09h00" },
  { hour: 10, label: "10h00" },
  { hour: 11, label: "11h00" },
  { hour: 12, label: "12h00" },
  { hour: 13, label: "13h00" },
  { hour: 14, label: "14h00" },
  { hour: 15, label: "15h00" },
  { hour: 16, label: "16h00" },
  { hour: 17, label: "17h00" },
  { hour: 18, label: "18h00" },
  { hour: 19, label: "19h00" },
  { hour: 20, label: "20h00" },
];

// Positionne proportionnellement chaque séance sur sa vraie plage horaire (ex: 9h00-11h00 = 2 lignes)
function layoutDaySessions(daySessions: LiveSession[]) {
  const minBound = FIRST_HOUR * 60;
  const maxBound = LAST_HOUR * 60;

  const items = daySessions
    .map((sess) => {
      const s = new Date(sess.startTime);
      const e = new Date(sess.endTime);
      const rawStart = s.getHours() * 60 + s.getMinutes();
      const rawEnd = e.getHours() * 60 + e.getMinutes();
      const startMin = Math.max(minBound, rawStart);
      const endMin = Math.min(maxBound, Math.max(startMin + 30, rawEnd));
      return { sess, startMin, endMin };
    })
    .filter((it) => it.startMin < maxBound && it.endMin > minBound)
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  // Regrouper les séances qui se chevauchent pour les afficher côte à côte
  type Placed = {
    sess: LiveSession;
    startMin: number;
    endMin: number;
    top: number;
    height: number;
    lane: number;
    totalLanes: number;
  };
  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = -1;
  let laneEnds: number[] = [];

  const flushCluster = () => {
    const count = Math.max(1, laneEnds.length);
    for (const p of cluster) {
      p.totalLanes = count;
      placed.push(p);
    }
    cluster = [];
    laneEnds = [];
    clusterEnd = -1;
  };

  for (const it of items) {
    if (cluster.length > 0 && it.startMin >= clusterEnd) {
      flushCluster();
    }
    let lane = laneEnds.findIndex((end) => end <= it.startMin);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(it.endMin);
    } else {
      laneEnds[lane] = it.endMin;
    }
    clusterEnd = Math.max(clusterEnd, it.endMin);
    const top = ((it.startMin - minBound) / 60) * ROW_HEIGHT + 3;
    const height = Math.max(((it.endMin - it.startMin) / 60) * ROW_HEIGHT - 6, 42);
    cluster.push({ ...it, top, height, lane, totalLanes: 1 });
  }
  if (cluster.length > 0) flushCluster();

  return placed;
}

export default function WeeklyTimetable({
  title = "Mon emploi du temps",
  subtitle = "Semaine en cours • Année scolaire 2026-2027",
  sessions,
  role,
  isEditable = false,
  onAddSession,
  onUpdateSession,
  onDeleteSession,
  onJoinSession,
  onWatchReplay,
  availableClasses = [],
  availableTeachers = [],
  availableSubjects = [],
  selectedClassId,
  onSelectClassId,
  selectedTeacherId,
  onSelectTeacherId,
  hideHeaderCreateButton = false,
}: WeeklyTimetableProps) {
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [monthOffset, setMonthOffset] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [selectedDayMobile, setSelectedDayMobile] = useState<number>(new Date().getDay());

  // Modales
  const [selectedSessionDetail, setSelectedSessionDetail] = useState<LiveSession | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<LiveSession | null>(null);

  // Formulaire d'édition / création Admin
  const [formSubjectId, setFormSubjectId] = useState("");
  const [formTeacherId, setFormTeacherId] = useState("");
  const [formClassId, setFormClassId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDayIndex, setFormDayIndex] = useState(0);
  const [formStartTime, setFormStartTime] = useState("17:30");
  const [formEndTime, setFormEndTime] = useState("19:00");
  const [formRoomId, setFormRoomId] = useState("");
  const [rooms, setRooms] = useState<Array<{ id: string; name: string; campus?: string; capacity?: number; isVirtual?: boolean }>>([]);

  useEffect(() => {
    if (!isEditable) return;
    gatewayFetch<any[]>("/scolarite/rooms", { timeoutMs: 3500 })
      .then((res) => {
        if (Array.isArray(res)) setRooms(res);
      })
      .catch(() => {});
  }, [isEditable]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Calcul du dimanche de début de semaine (semaine algérienne : Dimanche → Samedi)
  const weekStart = useMemo(() => {
    const now = new Date();
    const day = now.getDay(); // 0 = Dimanche .. 6 = Samedi
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + weekOffset * 7, 0, 0, 0, 0);
  }, [weekOffset]);

  // Détection temps réel de disponibilité des salles pour le jour/horaire choisi
  const roomConflicts = useMemo(() => {
    const map: Record<string, string> = {};
    const targetDate = new Date(weekStart);
    targetDate.setDate(targetDate.getDate() + formDayIndex);
    const [sH, sM] = formStartTime.split(":").map(Number);
    const [eH, eM] = formEndTime.split(":").map(Number);
    const startMs = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), sH || 0, sM || 0).getTime();
    const endMs = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), eH || 0, eM || 0).getTime();

    for (const s of sessions) {
      if (editingSession && s.id === editingSession.id) continue;
      if (s.status === "CANCELLED") continue;
      const rId = (s as any).roomId || (s as any).room?.id;
      if (!rId) continue;
      const sStart = new Date(s.startTime).getTime();
      const sEnd = new Date(s.endTime).getTime();
      if (startMs < sEnd && endMs > sStart) {
        map[rId] = s.title || "Séance planifiée";
      }
    }
    return map;
  }, [sessions, weekStart, formDayIndex, formStartTime, formEndTime, editingSession]);

  // Jours avec leurs dates réelles
  const weekDaysWithDates = useMemo(() => {
    return DAYS.map((d, idx) => {
      const dDate = new Date(weekStart);
      dDate.setDate(dDate.getDate() + idx);
      const isToday =
        new Date().toDateString() === dDate.toDateString();
      return {
        ...d,
        dateNum: dDate.getDate(),
        monthNum: dDate.getMonth() + 1,
        fullDate: dDate,
        isToday,
      };
    });
  }, [weekStart]);

  // Libellé exact de la semaine (gère aussi le changement de mois, ex: "Semaine du 27 décembre au 2 janvier")
  const weekLabel = useMemo(() => {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "long" });
    const startMonth = monthFormatter.format(weekStart);
    const endMonth = monthFormatter.format(weekEnd);
    if (startMonth === endMonth) {
      return `Semaine du ${weekStart.getDate()} au ${weekEnd.getDate()} ${endMonth}`;
    }
    return `Semaine du ${weekStart.getDate()} ${startMonth} au ${weekEnd.getDate()} ${endMonth}`;
  }, [weekStart]);

  // Filtrage des sessions selon les filtres Admin ou Parent
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (selectedClassId && selectedClassId !== "all") {
        if (s.subject?.classGroupId !== selectedClassId) return false;
      }
      if (selectedTeacherId && selectedTeacherId !== "all") {
        if (s.teacherId !== selectedTeacherId) return false;
      }
      return true;
    });
  }, [sessions, selectedClassId, selectedTeacherId]);

  // Indexation des sessions par jour (0 = Dimanche .. 6 = Samedi)
  const sessionsByDay = useMemo(() => {
    const map: Record<number, LiveSession[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    filteredSessions.forEach((s) => {
      const sDate = new Date(s.startTime);
      const sDayMidnight = new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate());
      const startMidnight = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
      const diffDays = Math.round((sDayMidnight.getTime() - startMidnight.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 6) {
        map[diffDays].push(s);
      }
    });

    // Trier les sessions par heure de début
    Object.keys(map).forEach((k) => {
      const dayIdx = parseInt(k);
      map[dayIdx].sort(
        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
    });

    return map;
  }, [filteredSessions, weekStart]);

  // Formatage des heures (ex: "17h30")
  const formatTimeSlot = (isoString: string) => {
    const d = new Date(isoString);
    const h = d.getHours();
    const m = d.getMinutes().toString().padStart(2, "0");
    return `${h}h${m === "00" ? "00" : m}`;
  };

  // Clé de date locale YYYY-MM-DD (évite tout décalage UTC)
  const toDateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // Métadonnées & grille du mois affiché (semaines algériennes : Dimanche → Samedi)
  const monthMeta = useMemo(() => {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const year = firstOfMonth.getFullYear();
    const month = firstOfMonth.getMonth();
    const rawLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(firstOfMonth);
    const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);

    const startDay = firstOfMonth.getDay(); // 0 = Dimanche .. 6 = Samedi
    const gridStart = new Date(year, month, 1 - startDay);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;
    const todayKey = toDateKey(now);

    const cells = Array.from({ length: totalCells }, (_, idx) => {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
      const key = toDateKey(date);
      return {
        date,
        key,
        dayNum: date.getDate(),
        inCurrentMonth: date.getMonth() === month,
        isToday: key === todayKey,
      };
    });

    return { year, month, label, cells };
  }, [monthOffset]);

  // Indexation des sessions par jour calendaire (YYYY-MM-DD) pour la vue Mois
  const sessionsByDateKey = useMemo(() => {
    const map: Record<string, LiveSession[]> = {};
    filteredSessions.forEach((s) => {
      const key = toDateKey(new Date(s.startTime));
      if (!map[key]) map[key] = [];
      map[key].push(s);
    });
    Object.values(map).forEach((list) => {
      list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    });
    return map;
  }, [filteredSessions]);

  // Aller directement à la semaine d'une date choisie depuis la vue Mois
  const handleJumpToDateWeek = (targetDate: Date) => {
    const now = new Date();
    const currentSunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const targetSunday = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() - targetDate.getDay());
    const diffWeeks = Math.round((targetSunday.getTime() - currentSunday.getTime()) / (1000 * 60 * 60 * 24 * 7));
    setWeekOffset(diffWeeks);
    setViewMode("week");
  };

  // Ouvrir le formulaire pour créer un nouveau cours
  const handleOpenAddModal = (dayIdx: number = 0, defaultHour: number = 17) => {
    setEditingSession(null);
    setFormDayIndex(dayIdx);
    setFormStartTime(`${defaultHour.toString().padStart(2, "0")}:30`);
    setFormEndTime(`${(defaultHour + 1).toString().padStart(2, "0")}:30`);
    setFormTitle("Cours & Approfondissement");
    setFormSubjectId(availableSubjects[0]?.id || "s-001");
    setFormTeacherId(availableTeachers[0]?.id || "d0000000-0000-0000-0000-000000000003");
    setFormClassId(availableClasses[0]?.id || "c0000000-0000-0000-0000-000000000001");
    setEditModalOpen(true);
  };

  // Ouvrir le formulaire pour modifier un cours existant
  const handleOpenEditModal = (sess: LiveSession) => {
    setEditingSession(sess);
    const sDate = new Date(sess.startTime);
    const eDate = new Date(sess.endTime);
    const sDayMidnight = new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate());
    const startMidnight = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
    const diffDays = Math.max(0, Math.min(6, Math.round((sDayMidnight.getTime() - startMidnight.getTime()) / (1000 * 60 * 60 * 24))));

    setFormDayIndex(diffDays);
    setFormStartTime(
      `${sDate.getHours().toString().padStart(2, "0")}:${sDate.getMinutes().toString().padStart(2, "0")}`
    );
    setFormEndTime(
      `${eDate.getHours().toString().padStart(2, "0")}:${eDate.getMinutes().toString().padStart(2, "0")}`
    );
    setFormTitle(sess.title);
    setFormSubjectId(sess.subjectId || availableSubjects[0]?.id || "");
    setFormTeacherId(sess.teacherId || availableTeachers[0]?.id || "");
    setFormClassId(sess.subject?.classGroupId || availableClasses[0]?.id || "");
    setEditModalOpen(true);
  };

  // Enregistrement Admin (Création ou Mise à jour)
  const handleSaveSessionForm = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedSubject = availableSubjects.find((s) => s.id === formSubjectId);
    const selectedTeacher = availableTeachers.find((t) => t.id === formTeacherId);
    const selectedClass = availableClasses.find((c) => c.id === formClassId);
    const selectedRoom = rooms.find((r) => r.id === formRoomId);

    if (formRoomId && roomConflicts[formRoomId]) {
      alert(`La salle sélectionnée est déjà occupée sur ce créneau par : ${roomConflicts[formRoomId]}`);
      return;
    }

    const targetDate = new Date(weekStart);
    targetDate.setDate(targetDate.getDate() + formDayIndex);

    const [sH, sM] = formStartTime.split(":").map(Number);
    const [eH, eM] = formEndTime.split(":").map(Number);

    const startDateTime = new Date(targetDate);
    startDateTime.setHours(sH, sM, 0, 0);

    const endDateTime = new Date(targetDate);
    endDateTime.setHours(eH, eM, 0, 0);

    if (editingSession) {
      // Mise à jour
      const updated: LiveSession = {
        ...editingSession,
        title: formTitle,
        subjectId: formSubjectId,
        teacherId: formTeacherId,
        room: selectedRoom ? { id: selectedRoom.id, name: selectedRoom.name } : editingSession.room,
        roomName: selectedRoom?.name || editingSession.roomName,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        className: selectedClass?.name || editingSession.className,
        subject: {
          id: formSubjectId,
          name: selectedSubject?.name || editingSession.subject?.name || "Matière",
          classGroupId: formClassId,
          className: selectedClass?.name || editingSession.subject?.className,
          isMandatory: true,
          createdAt: "",
        },
        teacher: selectedTeacher
          ? {
              id: selectedTeacher.id,
              firstName: selectedTeacher.firstName,
              lastName: selectedTeacher.lastName,
              role: "PROF",
              avatarUrl: null,
              createdAt: "",
              updatedAt: "",
              email: selectedTeacher.email,
            }
          : editingSession.teacher,
      };

      if (onUpdateSession) onUpdateSession(updated);
      showToast("Séance mise à jour avec succès !");
    } else {
      // Création
      const newSess: LiveSession = {
        id: `sess-${Date.now()}`,
        title: formTitle,
        subjectId: formSubjectId,
        teacherId: formTeacherId,
        room: selectedRoom ? { id: selectedRoom.id, name: selectedRoom.name } : null,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        roomName: selectedRoom?.name || `cours-${Date.now()}`,
        status: "SCHEDULED",
        createdAt: new Date().toISOString(),
        className: selectedClass?.name || "Classe",
        subject: {
          id: formSubjectId,
          name: selectedSubject?.name || "Matière",
          classGroupId: formClassId,
          className: selectedClass?.name,
          isMandatory: true,
          createdAt: "",
        },
        teacher: selectedTeacher
          ? {
              id: selectedTeacher.id,
              firstName: selectedTeacher.firstName,
              lastName: selectedTeacher.lastName,
              role: "PROF",
              avatarUrl: null,
              createdAt: "",
              updatedAt: "",
              email: selectedTeacher.email,
            }
          : null,
        attendance: [],
      };

      if (onAddSession) onAddSession(newSess);
      showToast("Nouvelle séance planifiée !");
    }

    setEditModalOpen(false);
  };

  // Suppression Admin
  const handleDeleteSession = (sessionId: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette séance de l'emploi du temps ?")) {
      if (onDeleteSession) onDeleteSession(sessionId);
      setSelectedSessionDetail(null);
      setEditModalOpen(false);
      showToast("Séance supprimée de l'emploi du temps.");
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-7 border border-navy/10 shadow-sm space-y-6">
      {/* Toast de confirmation */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-navy text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-2 border border-white/20">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER DE L'EMPLOI DU TEMPS (Inspiré de Figma Image 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-navy/10">
        <div>
          <h2 className="text-2xl font-black text-navy tracking-tight">{title}</h2>
          <p className="text-xs text-navy/60 font-medium mt-0.5">{subtitle}</p>
        </div>

        {/* Bouton d'action Admin : Ajouter un cours */}
        {isEditable && !hideHeaderCreateButton && (
          <button
            type="button"
            onClick={() => handleOpenAddModal(0, 17)}
            className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Planifier un cours</span>
          </button>
        )}
      </div>

      {/* CONTRÔLES DE NAVIGATION & VUES (Inspiré de Figma Image 2) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Navigation Semaine */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              viewMode === "month"
                ? setMonthOffset((prev) => prev - 1)
                : setWeekOffset((prev) => prev - 1)
            }
            className="w-8 h-8 rounded-xl bg-blue-vlight hover:bg-slate-200 border border-navy/10 flex items-center justify-center text-navy transition-colors cursor-pointer"
            title={viewMode === "month" ? "Mois précédent" : "Semaine précédente"}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-sm font-black text-navy px-2 select-none">
            {viewMode === "month" ? monthMeta.label : weekLabel}
          </div>

          <button
            type="button"
            onClick={() =>
              viewMode === "month"
                ? setMonthOffset((prev) => prev + 1)
                : setWeekOffset((prev) => prev + 1)
            }
            className="w-8 h-8 rounded-xl bg-blue-vlight hover:bg-slate-200 border border-navy/10 flex items-center justify-center text-navy transition-colors cursor-pointer"
            title={viewMode === "month" ? "Mois suivant" : "Semaine suivante"}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {(viewMode === "month" ? monthOffset !== 0 : weekOffset !== 0) && (
            <button
              type="button"
              onClick={() => {
                if (viewMode === "month") setMonthOffset(0);
                else setWeekOffset(0);
              }}
              className="text-xs font-bold text-teal-dark hover:underline ml-2 cursor-pointer"
            >
              Aujourd&apos;hui
            </button>
          )}
        </div>

        {/* Vues Semaine / Mois (Toggle Figma) */}
        <div className="flex items-center gap-2">
          {/* Sélecteur de filtres de classe pour Admin si fourni */}
          {onSelectClassId && availableClasses.length > 0 && (
            <select
              value={selectedClassId || "all"}
              onChange={(e) => onSelectClassId(e.target.value)}
              className="bg-blue-vlight border border-navy/10 px-3 py-1.5 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
            >
              <option value="all">Toutes les classes</option>
              {availableClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-navy/10">
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === "week"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-navy/60 hover:text-navy"
              }`}
            >
              Semaine
            </button>
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === "month"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-navy/60 hover:text-navy"
              }`}
            >
              Mois
            </button>
          </div>
        </div>
      </div>

      {/* VUE MOIS (Calendrier Dimanche → Samedi complet) */}
      {viewMode === "month" && (
        <div className="overflow-x-auto border border-navy/10 rounded-2xl bg-white shadow-2xs">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 bg-blue-vlight/50 border-b border-navy/10 text-center py-2.5">
              {DAYS.map((day) => (
                <div
                  key={day.key}
                  className="text-xs font-black text-navy uppercase tracking-wider border-r last:border-r-0 border-navy/10"
                >
                  {day.label}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthMeta.cells.map((cell) => {
                const daySessions = sessionsByDateKey[cell.key] || [];
                const visible = daySessions.slice(0, 3);
                const hiddenCount = daySessions.length - visible.length;
                return (
                  <div
                    key={cell.key}
                    onClick={() => handleJumpToDateWeek(cell.date)}
                    title={`Voir la semaine du ${cell.date.toLocaleDateString("fr-FR")}`}
                    className={`min-h-[108px] p-2 border-r border-b border-navy/10 flex flex-col gap-1 cursor-pointer transition-colors ${
                      cell.isToday
                        ? "bg-teal-50/70"
                        : cell.inCurrentMonth
                        ? "bg-white hover:bg-blue-vlight/30"
                        : "bg-slate-50/70 text-navy/35 hover:bg-slate-100/80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span
                        className={`text-xs font-black w-6 h-6 rounded-full flex items-center justify-center ${
                          cell.isToday
                            ? "bg-teal-600 text-white shadow-xs"
                            : cell.inCurrentMonth
                            ? "text-navy"
                            : "text-navy/35"
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {daySessions.length > 0 && (
                        <span className="text-[10px] font-bold text-navy/40">
                          {daySessions.length}
                        </span>
                      )}
                    </div>
                    {visible.map((sess) => {
                      const theme = getSubjectTheme(sess.subject?.name || sess.title);
                      return (
                        <button
                          key={sess.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSessionDetail(sess);
                          }}
                          className={`w-full text-left px-1.5 py-1 rounded-lg border text-[10px] font-bold truncate cursor-pointer ${theme.bg} ${theme.border} ${theme.text} hover:brightness-95`}
                        >
                          {formatTimeSlot(sess.startTime)} · {sess.subject?.name || sess.title}
                        </button>
                      );
                    })}
                    {hiddenCount > 0 && (
                      <div className="text-[10px] font-black text-teal-dark pl-1">
                        +{hiddenCount} autre(s)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* NAVIGATION RAPIDE PAR JOUR SUR MOBILE */}
      {viewMode === "week" && (
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
        {weekDaysWithDates.map((day) => (
          <button
            key={day.key}
            type="button"
            onClick={() => setSelectedDayMobile(day.key)}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex flex-col items-center shrink-0 transition-all ${
              selectedDayMobile === day.key
                ? "bg-navy text-white shadow-sm"
                : "bg-blue-vlight/80 text-navy/70 border border-navy/10"
            }`}
          >
            <span>{day.short}</span>
            <span className="text-[10px] opacity-80">{day.dateNum}</span>
          </button>
        ))}
      </div>
      )}

      {/* GRILLE D'EMPLOI DU TEMPS TYPE FIGMA */}
      {viewMode === "week" && (
      <div className="overflow-x-auto border border-navy/10 rounded-2xl bg-white shadow-2xs">
        <div className="min-w-[880px]">
          {/* Header des jours (Heures + Dimanche à Samedi = 8 colonnes) */}
          <div className="grid grid-cols-8 bg-blue-vlight/50 border-b border-navy/10 text-center py-3">
            <div className="text-xs font-black text-navy/40 uppercase tracking-wider py-1 border-r border-navy/10">
              Heures
            </div>
            {weekDaysWithDates.map((day) => (
              <div
                key={day.key}
                className={`py-1 border-r last:border-r-0 border-navy/10 ${
                  day.isToday ? "bg-teal-50/70" : ""
                }`}
              >
                <div className="text-xs font-black text-navy">
                  {day.short} {day.dateNum}
                </div>
                {day.isToday && (
                  <span className="inline-block mt-0.5 text-[9px] font-black uppercase text-teal-dark bg-teal-100/80 px-2 py-0.2 rounded-full">
                    Aujourd&apos;hui
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Corps de la grille : hauteur proportionnelle à la durée réelle de chaque séance */}
          <div className="grid grid-cols-8">
            {/* Colonne des heures (08h00 -> 20h00) */}
            <div className="border-r border-navy/10 bg-slate-50/40 select-none">
              {TIME_SLOTS.map((slot) => (
                <div
                  key={slot.hour}
                  style={{ height: ROW_HEIGHT }}
                  className="p-2.5 text-xs font-bold text-navy/50 border-b last:border-b-0 border-navy/10 flex items-start justify-center"
                >
                  {slot.label}
                </div>
              ))}
            </div>

            {/* 7 colonnes (Dimanche → Samedi) avec blocs positionnés selon heure début / fin */}
            {DAYS.map((day) => {
              const daySessions = sessionsByDay[day.key] || [];
              const placedSessions = layoutDaySessions(daySessions);

              return (
                <div
                  key={day.key}
                  style={{ height: TIME_SLOTS.length * ROW_HEIGHT }}
                  className="relative border-r last:border-r-0 border-navy/10"
                >
                  {/* Lignes horaires de fond (cliquables pour ajouter un cours en mode Admin) */}
                  {TIME_SLOTS.map((slot) => {
                    const slotStartMin = slot.hour * 60;
                    const slotEndMin = (slot.hour + 1) * 60;
                    const occupied = placedSessions.some(
                      (p) => p.startMin < slotEndMin && p.endMin > slotStartMin
                    );
                    return (
                      <div
                        key={slot.hour}
                        style={{ height: ROW_HEIGHT }}
                        className={`p-1.5 border-b last:border-b-0 border-navy/10 group transition-colors ${
                          isEditable ? "hover:bg-blue-50/30" : ""
                        }`}
                      >
                        {isEditable && !occupied && (
                          <button
                            type="button"
                            onClick={() => handleOpenAddModal(day.key, slot.hour)}
                            className="opacity-0 group-hover:opacity-100 w-full h-full border border-dashed border-navy/20 hover:border-turquoise rounded-xl flex items-center justify-center text-navy/40 hover:text-teal-dark transition-all text-xs font-bold gap-1 cursor-pointer"
                            title="Ajouter un cours ici"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* Blocs de cours proportionnels à leur durée (ex: 9h00-11h00 = 2 créneaux) */}
                  {placedSessions.map(({ sess, top, height, lane, totalLanes }) => {
                    const theme = getSubjectTheme(sess.subject?.name || sess.title);
                    const isLive = sess.status === "LIVE";
                    const isEnded = sess.status === "ENDED";
                    const widthPct = 100 / totalLanes;
                    const leftPct = lane * widthPct;

                    return (
                      <div
                        key={sess.id}
                        onClick={() => setSelectedSessionDetail(sess)}
                        style={{
                          top,
                          height,
                          left: `calc(${leftPct}% + 4px)`,
                          width: `calc(${widthPct}% - 8px)`,
                        }}
                        className={`absolute z-10 rounded-xl p-2.5 border transition-all cursor-pointer shadow-xs hover:shadow-md hover:z-20 overflow-hidden flex flex-col ${theme.bg} ${theme.border}`}
                      >
                        {/* Titre de la matière & Badge d'état */}
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <div className={`text-xs font-black leading-tight line-clamp-2 ${theme.text}`}>
                            {sess.subject?.name || sess.title}
                          </div>
                          {isLive ? (
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0 mt-1" />
                          ) : isEnded ? (
                            <span className="text-[9px] font-bold text-navy/40 shrink-0">
                              Terminé
                            </span>
                          ) : null}
                        </div>

                        {/* Horaires (ex: 9h00 - 11h00) */}
                        <div className="text-[11px] font-bold text-navy/70 flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3 text-navy/40 shrink-0" />
                          <span className="truncate">
                            {formatTimeSlot(sess.startTime)} - {formatTimeSlot(sess.endTime)}
                          </span>
                        </div>

                        {/* Contexte : Classe / Professeur / Salle */}
                        <div className="mt-1 text-[10px] text-navy/60 font-semibold truncate shrink-0">
                          {role === "PROF"
                            ? sess.className || "Groupe A"
                            : sess.teacher
                            ? `${sess.teacher.firstName} ${sess.teacher.lastName}`
                            : sess.className || "Cours en direct"}
                        </div>
                        {((sess as any).room?.name || (sess.roomName && !sess.roomName.startsWith("ecole-ai-") && !sess.roomName.startsWith("cours-"))) && (
                          <div className="text-[9px] font-bold text-teal-dark truncate shrink-0">
                            📍 {(sess as any).room?.name || sess.roomName}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* LÉGENDE PÉDAGOGIQUE SOUS LA GRILLE */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-navy/60 font-medium">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-navy">Matières :</span>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-blue-200 border border-blue-400" />
            <span>Mathématiques</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-rose-200 border border-rose-400" />
            <span>Français</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-200 border border-emerald-400" />
            <span>Sciences &amp; Physique</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-200 border border-amber-400" />
            <span>Anglais</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-purple-200 border border-purple-400" />
            <span>Histoire-Géo</span>
          </div>
        </div>

        <div className="text-[11px] text-navy/50">
          💡 Cliquez sur un cours pour voir les détails ou rejoindre la classe
        </div>
      </div>

      {/* MODALE 1 : DÉTAILS D'UN COURS SÉLECTIONNÉ */}
      {selectedSessionDetail && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-navy/10 animate-in fade-in zoom-in-95 space-y-5">
            {/* Header Modale */}
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-black uppercase text-teal-dark bg-teal-50 border border-teal-200/60 mb-2">
                  {selectedSessionDetail.subject?.name || "Matière"}
                </span>
                <h3 className="text-xl font-black text-navy">
                  {selectedSessionDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionDetail(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Infos du cours */}
            <div className="bg-blue-vlight/50 rounded-2xl p-4 border border-navy/10 space-y-3 text-xs text-navy">
              <div className="flex items-center justify-between">
                <span className="text-navy/60 font-semibold">Horaires :</span>
                <span className="font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-teal-dark" />
                  {formatTimeSlot(selectedSessionDetail.startTime)} -{" "}
                  {formatTimeSlot(selectedSessionDetail.endTime)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-navy/60 font-semibold">Classe &amp; Groupe :</span>
                <span className="font-bold">
                  {selectedSessionDetail.className || "Groupe non défini"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-navy/60 font-semibold">Salle / Lieu :</span>
                <span className="font-bold text-teal-dark">
                  {(selectedSessionDetail as any).room?.name
                    ? `📍 ${(selectedSessionDetail as any).room.name}`
                    : selectedSessionDetail.roomName &&
                      !selectedSessionDetail.roomName.startsWith("ecole-ai-") &&
                      !selectedSessionDetail.roomName.startsWith("cours-") &&
                      !selectedSessionDetail.roomName.startsWith("session-")
                    ? `📍 ${selectedSessionDetail.roomName}`
                    : "💻 Classe virtuelle / En ligne"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-navy/60 font-semibold">Enseignant :</span>
                <span className="font-bold">
                  {selectedSessionDetail.teacher
                    ? `${selectedSessionDetail.teacher.firstName} ${selectedSessionDetail.teacher.lastName}`
                    : "Professeur assigné"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-navy/60 font-semibold">Statut :</span>
                <span
                  className={`font-black px-2 py-0.5 rounded-full text-[10px] uppercase ${
                    selectedSessionDetail.status === "LIVE"
                      ? "bg-red-500 text-white animate-pulse"
                      : selectedSessionDetail.status === "ENDED"
                      ? "bg-navy/10 text-navy/70"
                      : "bg-blue-100 text-sky-800"
                  }`}
                >
                  {selectedSessionDetail.status === "LIVE"
                    ? "🔴 En Direct"
                    : selectedSessionDetail.status === "ENDED"
                    ? "Terminé (Replay dispo)"
                    : "Programmé"}
                </span>
              </div>
            </div>

            {/* Boutons d'actions selon le rôle */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              {/* Action Élève / Parent */}
              {(role === "ETUDIANT" || role === "PARENT") && (
                <>
                  {selectedSessionDetail.status === "SCHEDULED" && (() => {
                    const roomObj = (selectedSessionDetail as any).room;
                    const rn = selectedSessionDetail.roomName || "";
                    const isVirtual =
                      Boolean(roomObj?.isVirtual) ||
                      (!roomObj &&
                        (!rn ||
                          rn.startsWith("ecole-ai-") ||
                          rn.startsWith("cours-") ||
                          rn.startsWith("session-")));
                    return (
                      <div className="flex-1 bg-blue-50 text-sky-900 border border-blue-200 font-bold text-xs py-3 px-4 rounded-xl text-center">
                        {isVirtual
                          ? "💻 Classe virtuelle — Le bouton « Rejoindre » apparaîtra dès que le professeur démarre le direct."
                          : `📍 Séance en présentiel — ${roomObj?.name || rn}`}
                      </div>
                    );
                  })()}
                  {selectedSessionDetail.status === "LIVE" && onJoinSession && (
                    <button
                      type="button"
                      onClick={() => {
                        onJoinSession(selectedSessionDetail);
                        setSelectedSessionDetail(null);
                      }}
                      className="flex-1 bg-orange hover:bg-orange/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-orange/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Video className="w-4 h-4" />
                      <span>Rejoindre la classe en direct</span>
                    </button>
                  )}
                  {selectedSessionDetail.status === "ENDED" && onWatchReplay && (
                    <button
                      type="button"
                      onClick={() => {
                        onWatchReplay(selectedSessionDetail);
                        setSelectedSessionDetail(null);
                      }}
                      className="flex-1 bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-turquoise/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Visionner le replay</span>
                    </button>
                  )}
                </>
              )}

              {/* Action Enseignant */}
              {role === "PROF" && (() => {
                if (selectedSessionDetail.status === "ENDED") {
                  return selectedSessionDetail.replayUrl && onWatchReplay ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWatchReplay(selectedSessionDetail);
                        setSelectedSessionDetail(null);
                      }}
                      className="flex-1 bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-turquoise/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Visionner le replay</span>
                    </button>
                  ) : (
                    <div className="flex-1 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2">
                      <span>✓ Séance terminée</span>
                    </div>
                  );
                }
                const roomObj = (selectedSessionDetail as any).room;
                const rn = selectedSessionDetail.roomName || "";
                const isVirtualSession =
                  Boolean(roomObj?.isVirtual) ||
                  (!roomObj &&
                    (!rn ||
                      rn.startsWith("ecole-ai-") ||
                      rn.startsWith("cours-") ||
                      rn.startsWith("session-")));
                if (!isVirtualSession) {
                  return (
                    <div className="flex-1 bg-slate-100 text-navy/80 border border-navy/10 font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2">
                      <span>📍 Séance en présentiel — {roomObj?.name || rn}</span>
                    </div>
                  );
                }
                return onJoinSession ? (
                  <button
                    type="button"
                    onClick={() => {
                      onJoinSession(selectedSessionDetail);
                      setSelectedSessionDetail(null);
                    }}
                    className="flex-1 bg-orange hover:bg-orange/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-orange/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    <span>{selectedSessionDetail.status === "LIVE" ? "Reprendre le direct" : "Démarrer la classe virtuelle"}</span>
                  </button>
                ) : null;
              })()}

              {/* Actions Administrateur (Modifier / Supprimer) */}
              {isEditable && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEditModal(selectedSessionDetail);
                      setSelectedSessionDetail(null);
                    }}
                    className="flex-1 bg-orange hover:bg-orange/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-orange/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Modifier ce cours</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteSession(selectedSessionDetail.id)}
                    className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Supprimer</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALE 2 : FORMULAIRE ADMIN CRÉATION / MODIFICATION */}
      {isEditable && editModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-navy/10 animate-in fade-in zoom-in-95 space-y-5">
            <div className="flex items-center justify-between border-b border-navy/10 pb-3">
              <h3 className="text-lg font-black text-navy flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-teal-dark" />
                <span>
                  {editingSession ? "Modifier le cours" : "Planifier un cours"}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSessionForm} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-navy block mb-1">
                  Intitulé du cours
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none"
                  placeholder="Ex: Équations & Calcul Littéral"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-navy block mb-1">
                    Matière
                  </label>
                  <select
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none bg-white cursor-pointer"
                  >
                    {availableSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-navy block mb-1">
                    Classe / Groupe
                  </label>
                  <select
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none bg-white cursor-pointer"
                  >
                    {availableClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-navy block mb-1">
                  Professeur
                </label>
                <select
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none bg-white cursor-pointer"
                >
                  {availableTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firstName} {t.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-navy block mb-1">
                    Jour
                  </label>
                  <select
                    value={formDayIndex}
                    onChange={(e) => setFormDayIndex(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none bg-white cursor-pointer"
                  >
                    {DAYS.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-navy block mb-1">
                    Début
                  </label>
                  <input
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-navy block mb-1">
                    Fin
                  </label>
                  <input
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-navy/15 text-xs text-navy focus:border-turquoise outline-none"
                  />
                </div>
              </div>

              {/* Sélecteur de Salle avec disponibilité temps réel */}
              <div>
                <label className="text-xs font-bold text-navy block mb-1">
                  Salle / Lieu (disponibilité en direct)
                </label>
                <select
                  value={formRoomId}
                  onChange={(e) => setFormRoomId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-navy/15 text-xs font-bold text-navy focus:border-turquoise outline-none cursor-pointer"
                >
                  <option value="">💻 Classe virtuelle / En ligne</option>
                  {rooms.map((r) => {
                    const conflictTitle = roomConflicts[r.id];
                    return (
                      <option key={r.id} value={r.id} disabled={Boolean(conflictTitle)}>
                        {conflictTitle
                          ? `⚠️ ${r.name} — Occupée (${conflictTitle})`
                          : `✅ ${r.name} (${r.capacity || 30} pl.) — Disponible`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-navy/10">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/70 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-orange hover:bg-orange/90 text-white shadow-md shadow-orange/20 transition-all cursor-pointer"
                >
                  {editingSession ? "Enregistrer" : "Ajouter le cours"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

