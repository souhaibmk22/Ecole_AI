"use client";

import { useState } from "react";
import {
  UserCheck,
  Calendar as CalendarIcon,
  Clock,
  BookOpen,
  User,
  CheckCircle2,
  XCircle,
  Video,
  Play,
  ArrowLeft,
  X,
  Search,
  Filter,
  GraduationCap,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { LiveSession } from "@/lib/types";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import { useDebounce } from "@/hooks/useDebounce";
import PaginationBar from "@/components/ui/PaginationBar";
import TeacherUrgentAlertsBanner from "@/components/platform/TeacherUrgentAlertsBanner";
import ServerAttendanceHistoryPanel from "./ServerAttendanceHistoryPanel";
import { saveSessionAttendanceBatchAction } from "./actions";

interface PresencesClientViewProps {
  initialSessions: LiveSession[];
  allClasses?: Array<{ id: string; name: string; level: string; cycle: string; levelCode?: string | null }>;
  allSubjects?: Array<{ id: string; name: string; classGroupId?: string; className?: string; levelCode?: string | null }>;
  allTeachers?: Array<{ id: string; firstName: string; lastName: string }>;
  allStudents?: Array<{ id: string; firstName: string; lastName: string; classGroupIds?: string[] }>;
}

export default function PresencesClientView({
  initialSessions,
  allClasses = [],
  allSubjects = [],
  allTeachers = [],
  allStudents = [],
}: PresencesClientViewProps) {
  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, "PRESENT" | "RETARD" | "ABSENT">>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [attendanceSaveMsg, setAttendanceSaveMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const [activeView, setActiveView] = useState<"sessions" | "paginated">("sessions");
  const [selectedSessionForDetails, setSelectedSessionForDetails] = useState<LiveSession | null>(null);
  const [selectedReplaySession, setSelectedReplaySession] = useState<LiveSession | null>(null);

  // Filtres (par défaut : feuille d'aujourd'hui uniquement pour performance optimale)
  const todayIso = new Date().toISOString().slice(0, 10);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [selectedSubject, setSelectedSubject] = useState<string>("ALL");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("ALL");
  const [selectedReplay, setSelectedReplay] = useState<string>("ALL");
  const [selectedRate, setSelectedRate] = useState<string>("ALL");
  const [applied, setApplied] = useState({
    search: "",
    date: todayIso,
    className: "ALL",
    subject: "ALL",
    teacher: "ALL",
    replay: "ALL",
    rate: "ALL",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const debouncedSearch = useDebounce(applied.search, 150);

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setApplied({
      search: searchTerm,
      date: selectedDate,
      className: selectedClass,
      subject: selectedSubject,
      teacher: selectedTeacher,
      replay: selectedReplay,
      rate: selectedRate,
    });
  };

  const handleSetToday = () => {
    setSelectedDate(todayIso);
    setCurrentPage(1);
    setApplied((prev) => ({ ...prev, date: todayIso }));
  };

  const handleClearDate = () => {
    setSelectedDate("");
    setCurrentPage(1);
    setApplied((prev) => ({ ...prev, date: "" }));
  };

  // Extraction de TOUTES les classes de l'école (même celles qui n'ont pas encore de séances)
  const uniqueClasses = Array.from(
    new Set([
      ...allClasses.map((c) => c.name),
      ...sessions.map((s) => s.subject?.className).filter(Boolean),
    ])
  ).filter(Boolean) as string[];

  // Classe sélectionnée (pour filtrage en cascade Classe → Matière → Enseignant)
  const selectedClassObj = allClasses.find(
    (c) => c.name === selectedClass || c.id === selectedClass
  );

  // Matières logiquement compatibles avec la classe choisie :
  // union des matières présentes dans les séances de cette classe + matières du même levelCode
  const uniqueSubjects = Array.from(
    new Set(
      selectedClass === "ALL"
        ? [
            ...allSubjects.map((s) => s.name),
            ...sessions.map((s) => s.subject?.name).filter(Boolean),
          ]
        : [
            ...sessions
              .filter(
                (s) =>
                  (s.subject?.className || "").trim().toLowerCase() ===
                    selectedClass.trim().toLowerCase() ||
                  (selectedClassObj && s.subject?.classGroupId === selectedClassObj.id)
              )
              .map((s) => s.subject?.name)
              .filter(Boolean),
            ...allSubjects
              .filter(
                (sub) =>
                  (selectedClassObj?.levelCode &&
                    sub.levelCode &&
                    sub.levelCode === selectedClassObj.levelCode) ||
                  (selectedClassObj && sub.classGroupId === selectedClassObj.id) ||
                  (sub.className &&
                    sub.className.trim().toLowerCase() === selectedClass.trim().toLowerCase())
              )
              .map((sub) => sub.name),
          ]
    )
  ).filter(Boolean) as string[];

  // Enseignants logiquement compatibles avec la classe (et la matière si choisie)
  const matchingTeacherNamesFromSessions = sessions
    .filter((s) => {
      const okClass =
        selectedClass === "ALL" ||
        (s.subject?.className || "").trim().toLowerCase() ===
          selectedClass.trim().toLowerCase() ||
        (selectedClassObj && s.subject?.classGroupId === selectedClassObj.id);
      const okSub =
        selectedSubject === "ALL" ||
        (s.subject?.name || "").trim().toLowerCase() ===
          selectedSubject.trim().toLowerCase();
      return okClass && okSub;
    })
    .map((s) =>
      s.teacher ? `${s.teacher.firstName || ""} ${s.teacher.lastName || ""}`.trim() : ""
    )
    .filter(Boolean);

  const uniqueTeachers = Array.from(
    new Set(
      selectedClass === "ALL" && selectedSubject === "ALL"
        ? [
            ...allTeachers.map((t) => `${t.firstName || ""} ${t.lastName || ""}`.trim()),
            ...matchingTeacherNamesFromSessions,
          ]
        : matchingTeacherNamesFromSessions
    )
  ).filter(Boolean) as string[];

  // Filtrage combiné avec recherche debouncée et normalisation insensible à la casse
  const filteredSessions = sessions.filter((s) => {
    const search = debouncedSearch.trim().toLowerCase();
    const subName = (s.subject?.name || "").trim().toLowerCase();
    const className = (s.subject?.className || "").trim().toLowerCase();
    const teacherName = `${s.teacher?.firstName || ""} ${s.teacher?.lastName || ""}`.trim().toLowerCase();
    const title = s.title.toLowerCase();

    const matchesSearch =
      !search ||
      subName.includes(search) ||
      className.includes(search) ||
      teacherName.includes(search) ||
      title.includes(search);

    const matchesDate =
      !applied.date ||
      (s.startTime ? new Date(s.startTime).toISOString().slice(0, 10) === applied.date : false);

    const filterClass = applied.className.trim().toLowerCase();
    const matchesClass =
      applied.className === "ALL" ||
      className === filterClass ||
      s.subject?.classGroupId === applied.className;

    const filterSubject = applied.subject.trim().toLowerCase();
    const matchesSubject =
      applied.subject === "ALL" ||
      subName === filterSubject ||
      s.subject?.id === applied.subject;

    const filterTeacher = applied.teacher.trim().toLowerCase();
    const matchesTeacher =
      applied.teacher === "ALL" ||
      teacherName === filterTeacher ||
      s.teacher?.id === applied.teacher ||
      s.teacherId === applied.teacher;

    const matchesReplay =
      applied.replay === "ALL"
        ? true
        : applied.replay === "HAS_REPLAY"
        ? !!s.replayUrl
        : !s.replayUrl;

    const presentCount = (s.attendance || []).filter((a) => a.present).length;
    const totalInClass = s.attendance?.length || 0;
    const rate =
      totalInClass > 0 ? Math.round((presentCount / totalInClass) * 100) : 100;

    const matchesRate =
      applied.rate === "ALL"
        ? true
        : applied.rate === "HIGH"
        ? rate >= 80
        : applied.rate === "MED"
        ? rate >= 50 && rate < 80
        : rate < 50;

    return (
      matchesDate &&
      matchesSearch &&
      matchesClass &&
      matchesSubject &&
      matchesTeacher &&
      matchesReplay &&
      matchesRate
    );
  });

  // Pagination intelligente
  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE));
  const paginatedSessions = filteredSessions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Réinitialiser la page sur changement de filtres
  const hasActiveFilters =
    searchTerm !== "" ||
    selectedDate !== todayIso ||
    selectedClass !== "ALL" ||
    selectedSubject !== "ALL" ||
    selectedTeacher !== "ALL" ||
    selectedReplay !== "ALL" ||
    selectedRate !== "ALL";

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedDate(todayIso);
    setSelectedClass("ALL");
    setSelectedSubject("ALL");
    setSelectedTeacher("ALL");
    setSelectedReplay("ALL");
    setSelectedRate("ALL");
    setCurrentPage(1);
    setApplied({
      search: "",
      date: todayIso,
      className: "ALL",
      subject: "ALL",
      teacher: "ALL",
      replay: "ALL",
      rate: "ALL",
    });
  };

  // Calcul des statistiques globales
  const totalSessions = sessions.length;
  let totalPresences = 0;
  let totalAttendancesCount = 0;

  sessions.forEach((s) => {
    (s.attendance || []).forEach((a) => {
      totalAttendancesCount++;
      if (a.present) totalPresences++;
    });
  });

  const globalRate =
    totalAttendancesCount > 0 ? Math.round((totalPresences / totalAttendancesCount) * 100) : 100;

  return (
    <div className="space-y-8">
      <TeacherUrgentAlertsBanner />
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark text-xs font-bold uppercase tracking-wider mb-2">
            <UserCheck className="w-3.5 h-3.5" />
            Supervision &amp; Émargements
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Suivi des Présences aux Cours
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Consultez les feuilles d&apos;émargement des séances en direct, les taux de présence et les replays associés.
          </p>
        </div>

        <Link
          href="/admin"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-navy/10 text-xs font-bold text-navy hover:bg-navy/5 transition-colors self-start md:self-auto"
        >
          <ArrowLeft className="w-4 h-4 text-orange" />
          Tableau de bord
        </Link>
      </div>

      {/* Sélecteur de vue pleine largeur : Feuilles de séance vs Historique paginé serveur & Présence Profs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-full">
        <button
          type="button"
          onClick={() => setActiveView("sessions")}
          className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeView === "sessions"
              ? "bg-navy text-white shadow-sm"
              : "text-navy/60 hover:text-navy hover:bg-slate-50"
          }`}
        >
          Feuilles de séance
        </button>
        <button
          type="button"
          onClick={() => setActiveView("paginated")}
          className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeView === "paginated"
              ? "bg-turquoise text-white shadow-sm"
              : "text-navy/60 hover:text-navy hover:bg-slate-50"
          }`}
        >
          Historique paginé &amp; Présence Profs
        </button>
      </div>

      {activeView === "paginated" && (
        <ServerAttendanceHistoryPanel
          allClasses={allClasses.map((c) => ({ id: c.id, name: c.name, levelCode: c.levelCode }))}
          allSubjects={allSubjects}
          allTeachers={allTeachers}
          allStudents={allStudents}
          sessions={sessions}
        />
      )}

      {activeView === "sessions" && (
      <>
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-navy/40 block mb-1">
            Total Séances de Direct
          </span>
          <div className="text-3xl font-black text-navy">{totalSessions}</div>
          <p className="text-xs text-navy/50 mt-1">Cours programmés et délivrés</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-teal-dark block mb-1">
            Taux de Présence Moyen
          </span>
          <div className="text-3xl font-black text-turquoise">{globalRate}%</div>
          <p className="text-xs text-navy/50 mt-1">{totalPresences} présences enregistrées</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange block mb-1">
            Replays Disponibles
          </span>
          <div className="text-3xl font-black text-orange">
            {sessions.filter((s) => !!s.replayUrl).length}
          </div>
          <p className="text-xs text-navy/50 mt-1">Vidéos enregistrées pour les élèves</p>
        </div>
      </div>

      {/* Search & Comprehensive Filters Bar */}
      <div className="bg-white rounded-3xl p-5 border border-navy/5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Barre de recherche */}
          <div className="relative w-full lg:max-w-md">
            <Search className="w-4 h-4 text-navy/40 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par matière, classe, professeur, titre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise focus:bg-white outline-none transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/40 hover:text-navy p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end lg:self-auto">
            <button
              type="button"
              onClick={handleSetToday}
              className={`px-3 py-2 rounded-xl text-xs font-black cursor-pointer border transition-colors ${
                applied.date === todayIso
                  ? "bg-teal-50 text-teal-dark border-teal-200"
                  : "bg-white text-navy/70 border-navy/10 hover:bg-blue-vlight"
              }`}
            >
              Aujourd&apos;hui
            </button>
            <button
              type="button"
              onClick={handleClearDate}
              className={`px-3 py-2 rounded-xl text-xs font-black cursor-pointer border transition-colors ${
                !applied.date
                  ? "bg-navy text-white border-navy"
                  : "bg-white text-navy/70 border-navy/10 hover:bg-blue-vlight"
              }`}
            >
              Toutes dates
            </button>
            <button
              type="button"
              onClick={handleApplyFilters}
              className="px-4 py-2 rounded-xl bg-navy hover:bg-navy/90 text-white font-black text-xs cursor-pointer shadow-xs"
            >
              Appliquer
            </button>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange/10 hover:bg-orange/20 text-orange font-bold text-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>
        </div>

        {/* Ligne des Sélecteurs de Filtres Spécifiques */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-navy/5">
          {/* Filtre par Jour (Calendrier) */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Date (Calendrier)
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors"
            />
          </div>
          {/* Filtre par Classe */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Classe / Groupe
            </label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSubject("ALL");
                setSelectedTeacher("ALL");
              }}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors"
            >
              <option value="ALL">Toutes les classes</option>
              {uniqueClasses.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre par Matière (filtré selon la classe) */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Matière
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                setSelectedTeacher("ALL");
              }}
              disabled={selectedClass !== "ALL" && uniqueSubjects.length === 0}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors disabled:opacity-50"
            >
              <option value="ALL">
                {selectedClass === "ALL"
                  ? "Toutes les matières"
                  : uniqueSubjects.length === 0
                  ? "Aucune matière"
                  : `Matières de la classe (${uniqueSubjects.length})`}
              </option>
              {uniqueSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre par Enseignant (filtré selon la classe et la matière) */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Enseignant
            </label>
            <select
              value={selectedTeacher}
              onChange={(e) => setSelectedTeacher(e.target.value)}
              disabled={(selectedClass !== "ALL" || selectedSubject !== "ALL") && uniqueTeachers.length === 0}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors disabled:opacity-50"
            >
              <option value="ALL">
                {selectedClass === "ALL" && selectedSubject === "ALL"
                  ? "Tous les enseignants"
                  : uniqueTeachers.length === 0
                  ? "Aucun enseignant"
                  : `Enseignants (${uniqueTeachers.length})`}
              </option>
              {uniqueTeachers.map((tch) => (
                <option key={tch} value={tch}>
                  {tch}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre par Replay */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Replay Vidéo
            </label>
            <select
              value={selectedReplay}
              onChange={(e) => setSelectedReplay(e.target.value)}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors"
            >
              <option value="ALL">Tous les statuts Replay</option>
              <option value="HAS_REPLAY">🎬 Replay disponible</option>
              <option value="NO_REPLAY">❌ Sans Replay</option>
            </select>
          </div>

          {/* Filtre par Taux de Présence */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-navy/50 block mb-1">
              Taux d&apos;Assiduité
            </label>
            <select
              value={selectedRate}
              onChange={(e) => setSelectedRate(e.target.value)}
              className="w-full px-3 py-2 bg-blue-vlight/40 hover:bg-blue-vlight/70 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer transition-colors"
            >
              <option value="ALL">Tous les taux</option>
              <option value="HIGH">🟢 Assiduité Forte (≥ 80%)</option>
              <option value="MED">🟡 Assiduité Moyenne (50-79%)</option>
              <option value="LOW">🔴 Assiduité Faible (&lt; 50%)</option>
            </select>
          </div>
        </div>

        {/* Compteur de résultats filtrés */}
        <div className="text-[11px] font-bold text-navy/50 pt-1">
          {filteredSessions.length} séance{filteredSessions.length > 1 ? "s" : ""} affichée{filteredSessions.length > 1 ? "s" : ""} sur {sessions.length} au total
        </div>
      </div>

      {/* Sessions Table */}
      <div className="bg-white rounded-3xl border border-navy/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-vlight/60 border-b border-navy/5 text-[11px] font-black uppercase tracking-wider text-navy/50">
                <th className="py-4 px-6">Séance &amp; Matière</th>
                <th className="py-4 px-6">Enseignant</th>
                <th className="py-4 px-6">Date &amp; Horaire</th>
                <th className="py-4 px-6">Taux de Présence</th>
                <th className="py-4 px-6">Replay</th>
                <th className="py-4 px-6 text-right">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5 text-xs font-medium text-navy">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 px-6 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-orange/10 text-orange flex items-center justify-center mx-auto">
                        <CalendarIcon className="w-6 h-6" />
                      </div>
                      <div className="font-bold text-navy text-sm">
                        {selectedClass !== "ALL"
                          ? `Aucune séance enregistrée pour "${selectedClass}"`
                          : selectedSubject !== "ALL"
                          ? `Aucun cours trouvé pour la matière "${selectedSubject}"`
                          : selectedTeacher !== "ALL"
                          ? `Aucun cours trouvé pour l'enseignant "${selectedTeacher}"`
                          : selectedReplay === "HAS_REPLAY"
                          ? "Aucun replay vidéo disponible pour cette sélection"
                          : "Aucune séance ne correspond aux critères sélectionnés"}
                      </div>
                      <p className="text-xs text-navy/60 leading-relaxed">
                        {selectedClass !== "ALL"
                          ? `La classe "${selectedClass}" n'a pas encore de direct planifié ou archivé. Vous pouvez programmer une nouvelle séance depuis le Planning global.`
                          : "Ajustez vos filtres de recherche ou planifiez une nouvelle séance pour cette matière / enseignant."}
                      </p>
                      <div className="flex items-center justify-center gap-3 pt-2">
                        <button
                          onClick={() => {
                            setSearchTerm("");
                            setSelectedClass("ALL");
                            setSelectedSubject("ALL");
                            setSelectedTeacher("ALL");
                            setSelectedReplay("ALL");
                            setSelectedRate("ALL");
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-navy/70 bg-navy/5 hover:bg-navy/10 transition-colors cursor-pointer"
                        >
                          Réinitialiser les filtres
                        </button>
                        <Link
                          href="/admin/planning"
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-orange hover:bg-orange/90 transition-colors shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <CalendarIcon className="w-3.5 h-3.5" />
                          <span>Programmer une séance</span>
                        </Link>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedSessions.map((s) => {
                  const startDate = new Date(s.startTime);
                  const teacherName = s.teacher
                    ? `${s.teacher.firstName || ""} ${s.teacher.lastName || ""}`.trim()
                    : "Professeur";

                  const presentCount = (s.attendance || []).filter((a) => a.present).length;
                  const totalInClass = s.attendance?.length || 0;
                  const rate =
                    totalInClass > 0 ? Math.round((presentCount / totalInClass) * 100) : 100;

                  return (
                    <tr key={s.id} className="hover:bg-blue-vlight/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-navy text-sm">{s.title}</div>
                        <div className="text-[11px] text-navy/50 mt-0.5">
                          {s.subject?.name} • <span className="font-semibold text-teal-dark">{s.subject?.className}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 font-bold text-navy">
                          <User className="w-3.5 h-3.5 text-navy/40" />
                          <span>{teacherName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-navy/60 font-medium">
                        {startDate.toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        à {startDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-black px-2.5 py-0.5 rounded-full text-[10px] ${
                              rate >= 80
                                ? "bg-teal-50 text-teal-dark"
                                : rate >= 50
                                ? "bg-orange/10 text-orange"
                                : "bg-red-50 text-red-600"
                            }`}
                          >
                            {presentCount} / {totalInClass} ({rate}%)
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {s.replayUrl ? (
                          <button
                            onClick={() => setSelectedReplaySession(s)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-orange bg-orange/10 hover:bg-orange/20 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-orange" /> Voir Replay
                          </button>
                        ) : (
                          <span className="text-[10px] text-navy/40">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => setSelectedSessionForDetails(s)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-vlight hover:bg-turquoise/15 text-navy hover:text-teal-dark font-bold text-xs transition-colors cursor-pointer border border-navy/5"
                        >
                          Voir l&apos;appel ➔
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Barre de pagination */}
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredSessions.length}
          itemsPerPage={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemName="séances"
        />
      </div>

      {/* MODALE : Détail de la Feuille d'Émargement */}
      {selectedSessionForDetails && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  Feuille d&apos;Émargement Officielle
                </span>
                <h3 className="text-xl font-black text-navy">{selectedSessionForDetails.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedSessionForDetails.subject?.name} • {selectedSessionForDetails.subject?.className}
                </p>
              </div>
              <button
                onClick={() => setSelectedSessionForDetails(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Enseignant + Liste complète des élèves (pointés + inscrits dans le groupe) */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(() => {
                const existingAtts = Array.isArray(selectedSessionForDetails.attendance)
                  ? selectedSessionForDetails.attendance
                  : [];
                const teacherId = (selectedSessionForDetails as any).teacherId || selectedSessionForDetails.teacher?.id;
                const teacherAtt = teacherId
                  ? existingAtts.find((a) => a.studentId === teacherId)
                  : undefined;
                const teacherInfo =
                  selectedSessionForDetails.teacher ||
                  allTeachers.find((t) => t.id === teacherId);

                // Fusionner les élèves déjà émargés + ceux inscrits dans le groupe de la séance
                const sessClassId = (selectedSessionForDetails as any).classGroupId || selectedSessionForDetails.subject?.classGroupId;
                const classRoster = sessClassId
                  ? allStudents.filter((st) => Array.isArray(st.classGroupIds) && st.classGroupIds.includes(sessClassId))
                  : [];
                const mergedMap = new Map<string, any>();
                for (const att of existingAtts) {
                  if (teacherId && att.studentId === teacherId) continue;
                  mergedMap.set(att.studentId, att);
                }
                for (const st of classRoster) {
                  if (!mergedMap.has(st.id)) {
                    mergedMap.set(st.id, {
                      id: `pending-${st.id}`,
                      studentId: st.id,
                      status: "EN_ATTENTE",
                      present: false,
                      student: {
                        id: st.id,
                        firstName: st.firstName,
                        lastName: st.lastName,
                        email: "",
                      },
                    });
                  }
                }
                const studentRows = Array.from(mergedMap.values());

                return (
                  <>
                    {/* Ligne Enseignant */}
                    {teacherInfo && (() => {
                      const currentTStatus =
                        draftStatuses[teacherInfo.id] ||
                        (teacherAtt?.status === "PRESENT" || teacherAtt?.status === "RETARD" || teacherAtt?.status === "ABSENT"
                          ? teacherAtt.status
                          : undefined);
                      return (
                        <div className="p-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                              <GraduationCap className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-navy text-xs">
                                {teacherInfo.firstName} {teacherInfo.lastName}{" "}
                                <span className="ml-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                  Enseignant
                                </span>
                              </div>
                              <div className="text-[10px] text-navy/60 font-medium">
                                {currentTStatus === "PRESENT"
                                  ? "Présent"
                                  : currentTStatus === "RETARD"
                                  ? "En retard"
                                  : currentTStatus === "ABSENT"
                                  ? "Absent"
                                  : "Auto-marqué Présent à la validation des élèves"}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {(["PRESENT", "RETARD", "ABSENT"] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setDraftStatuses((prev) => ({ ...prev, [teacherInfo.id]: st }))
                                }
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ${
                                  currentTStatus === st
                                    ? st === "PRESENT"
                                      ? "bg-emerald-600 text-white border-emerald-600"
                                      : st === "RETARD"
                                      ? "bg-amber-500 text-white border-amber-500"
                                      : "bg-red-600 text-white border-red-600"
                                    : "bg-white text-navy/60 border-navy/15 hover:bg-slate-50"
                                }`}
                              >
                                {st === "PRESENT" ? "P" : st === "RETARD" ? "R" : "A"}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Lignes Élèves */}
                    {studentRows.length === 0 ? (
                      <div className="text-center py-6 text-xs text-navy/40">
                        Aucun élève inscrit pour cette séance.
                      </div>
                    ) : (
                      studentRows.map((att) => {
                        const studentName = att.student
                          ? `${att.student.firstName || ""} ${att.student.lastName || ""}`.trim() ||
                            att.student.email
                          : "Élève";

                        const selectedSt =
                          draftStatuses[att.studentId] ||
                          (att.status === "PRESENT" || att.status === "RETARD" || att.status === "ABSENT"
                            ? att.status
                            : undefined);

                        const statusBg =
                          selectedSt === "PRESENT"
                            ? "bg-teal-50/60 border-turquoise/30"
                            : selectedSt === "RETARD"
                            ? "bg-amber-50/60 border-amber-200"
                            : selectedSt === "ABSENT"
                            ? "bg-red-50/50 border-red-200"
                            : "bg-blue-50/40 border-sky-200";
                        const iconBg =
                          selectedSt === "PRESENT"
                            ? "bg-turquoise text-white"
                            : selectedSt === "RETARD"
                            ? "bg-amber-500 text-white"
                            : selectedSt === "ABSENT"
                            ? "bg-red-500 text-white"
                            : "bg-sky-100 text-sky-700";
                        const icon =
                          selectedSt === "PRESENT" ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : selectedSt === "ABSENT" ? (
                            <XCircle className="w-4 h-4" />
                          ) : (
                            <Clock className="w-4 h-4" />
                          );
                        const statusBadgeText =
                          selectedSt === "PRESENT"
                            ? "Présent"
                            : selectedSt === "RETARD"
                            ? "En retard"
                            : selectedSt === "ABSENT"
                            ? "Absent"
                            : "Inscrit — En attente d'appel";

                        return (
                          <div
                            key={att.studentId}
                            className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${statusBg}`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${iconBg}`}
                              >
                                {icon}
                              </div>
                              <div>
                                <div className="font-bold text-navy text-xs">{studentName}</div>
                                <div className="text-[10px] text-navy/60 font-medium">
                                  {statusBadgeText}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {(["PRESENT", "RETARD", "ABSENT"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() =>
                                    setDraftStatuses((prev) => ({ ...prev, [att.studentId]: st }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ${
                                    selectedSt === st
                                      ? st === "PRESENT"
                                        ? "bg-emerald-600 text-white border-emerald-600"
                                        : st === "RETARD"
                                        ? "bg-amber-500 text-white border-amber-500"
                                        : "bg-red-600 text-white border-red-600"
                                      : "bg-white text-navy/60 border-navy/15 hover:bg-slate-50"
                                  }`}
                                >
                                  {st === "PRESENT" ? "P" : st === "RETARD" ? "R" : "A"}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                );
              })()}
            </div>

            {attendanceSaveMsg && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-bold border ${
                  attendanceSaveMsg.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {attendanceSaveMsg.ok ? "✓ " : "⚠ "}
                {attendanceSaveMsg.msg}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={savingAttendance || Object.keys(draftStatuses).length === 0}
                onClick={async () => {
                  const records = Object.entries(draftStatuses).map(([studentId, status]) => ({
                    studentId,
                    status,
                  }));
                  setSavingAttendance(true);
                  setAttendanceSaveMsg(null);
                  const res = await saveSessionAttendanceBatchAction({
                    sessionId: selectedSessionForDetails.id,
                    records,
                  });
                  setSavingAttendance(false);
                  if (res.success) {
                    const updatedAtts = [...(selectedSessionForDetails.attendance || [])];
                    for (const rec of records) {
                      const idx = updatedAtts.findIndex((a) => a.studentId === rec.studentId);
                      const rowObj: any = {
                        id: idx >= 0 ? updatedAtts[idx].id : `att-${rec.studentId}`,
                        sessionId: selectedSessionForDetails.id,
                        studentId: rec.studentId,
                        status: rec.status,
                        present: rec.status === "PRESENT" || rec.status === "RETARD",
                        markedAt: new Date().toISOString(),
                        student:
                          (idx >= 0 ? updatedAtts[idx].student : null) ||
                          allStudents.find((s) => s.id === rec.studentId) ||
                          allTeachers.find((t) => t.id === rec.studentId) ||
                          null,
                      };
                      if (idx >= 0) updatedAtts[idx] = rowObj;
                      else updatedAtts.push(rowObj);
                    }
                    const nextSess = { ...selectedSessionForDetails, attendance: updatedAtts };
                    setSelectedSessionForDetails(nextSess);
                    setSessions((prev) =>
                      prev.map((s) => (s.id === nextSess.id ? nextSess : s))
                    );
                    setDraftStatuses({});
                    setAttendanceSaveMsg({
                      ok: true,
                      msg: "Feuille d'émargement enregistrée ! (Prof marqué Présent auto si non précisé.)",
                    });
                  } else {
                    setAttendanceSaveMsg({
                      ok: false,
                      msg: res.error || "Erreur lors de l'enregistrement.",
                    });
                  }
                }}
                className="flex-1 bg-orange hover:bg-orange/90 disabled:opacity-45 text-white font-black text-xs py-3.5 rounded-xl transition-colors cursor-pointer"
              >
                {savingAttendance ? "Enregistrement..." : "✓ Valider la feuille d'émargement"}
              </button>
              <button
                onClick={() => {
                  setSelectedSessionForDetails(null);
                  setDraftStatuses({});
                  setAttendanceSaveMsg(null);
                }}
                className="px-5 bg-navy text-white font-bold text-xs py-3.5 rounded-xl hover:bg-navy/90 transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE : Visionneuse Replay Vidéo */}
      {selectedReplaySession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-turquoise" />
                  Replay Vidéo de Cours
                </span>
                <h3 className="text-xl font-black text-navy">{selectedReplaySession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedReplaySession.subject?.name} • {selectedReplaySession.subject?.className}
                </p>
              </div>
              <button
                onClick={() => setSelectedReplaySession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl hover:bg-navy/5 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center">
              {selectedReplaySession.replayUrl ? (
                <ReplayPlayer
                  src={selectedReplaySession.replayUrl}
                  title={`${selectedReplaySession.subject?.name} • ${selectedReplaySession.title}`}
                />
              ) : (
                <div className="text-white/40 text-xs bg-black w-full h-full flex items-center justify-center">
                  Aucune vidéo disponible
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-navy/50">
                Visionnage en streaming sécurisé de la séance.
              </span>

              <button
                onClick={() => setSelectedReplaySession(null)}
                className="px-6 py-2.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy/90 transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
