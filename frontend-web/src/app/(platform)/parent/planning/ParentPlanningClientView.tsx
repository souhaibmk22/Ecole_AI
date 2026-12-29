"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  Calendar,
  Clock,
  User,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Video,
  ChevronRight,
  Filter,
  PhoneOff,
  UserCheck,
  LayoutGrid,
  ListFilter,
  Award,
  Search,
  BookOpen,
  Loader2,
} from "lucide-react";
import { ParentChildInfo, LiveSession, AdminMeeting } from "@/lib/types";
import ParentChildSelector from "@/components/platform/ParentChildSelector";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import JitsiEmbed from "@/components/platform/JitsiEmbed";
import WeeklyTimetable from "@/components/platform/WeeklyTimetable";
import { getMockLiveSessions } from "@/lib/mock/mockData";
import { fetchChildPlanningAndAttendanceAction } from "../actions";

interface ParentPlanningClientViewProps {
  initialChildren: ParentChildInfo[];
  initialMeetings?: AdminMeeting[];
  parentProfile?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email?: string;
  };
}

export default function ParentPlanningClientView({
  initialChildren,
  initialMeetings = [],
  parentProfile,
}: ParentPlanningClientViewProps) {
  const [childrenList] = useState<ParentChildInfo[]>(initialChildren);
  const [selectedChildId, setSelectedChildId] = useState<string>(
    initialChildren[0]?.id || ""
  );

  const [meetings, setMeetings] = useState<AdminMeeting[]>(initialMeetings);
  const [activeMeetingSession, setActiveMeetingSession] = useState<AdminMeeting | null>(null);

  const [sessions, setSessions] = useState<any[]>([]);
  const [className, setClassName] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "present" | "absences" | "replays" | "live">("all");
  const [viewMode, setViewMode] = useState<"timetable" | "cards">("timetable");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReplaySession, setSelectedReplaySession] = useState<any | null>(null);

  const activeChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const effectiveSessions = useMemo(() => {
    if (sessions && sessions.length > 0) return sessions;
    const isEmma = activeChild?.id === "d0000000-0000-0000-0000-000000000006";
    const classId = isEmma
      ? "c0000000-0000-0000-0000-000000000002"
      : "c0000000-0000-0000-0000-000000000001";
    return getMockLiveSessions().filter((s) => s.subject?.classGroupId === classId);
  }, [sessions, activeChild]);

  const parentDisplayName = `Parent (${parentProfile?.firstName || "Parent"} ${parentProfile?.lastName || ""})`.trim();

  const getMeetingOrganizerLabel = (m: AdminMeeting) => {
    const cr = m.creator;
    if (!cr) return "Direction Générale";
    const fullName = `${cr.firstName || ""} ${cr.lastName || ""}`.trim();
    if (cr.role === "SUPER_ADMIN" || cr.role === "DIRECTION") {
      return fullName ? `Direction Générale (${fullName})` : "Direction Générale";
    }
    if (cr.role === "ADMIN") {
      return fullName ? `Administration (${fullName})` : "Administration";
    }
    if (cr.role === "PROF") {
      return fullName ? `Prof. ${fullName}` : "Professeur";
    }
    if (fullName) return fullName;
    if (cr.email) return cr.email;
    return "Direction Générale";
  };

  // Cache mémoire instantané 0ms par élève
  const planningCache = useRef<Record<string, { sessions: any[]; className: string }>>({});

  const handleSelectChild = (childId: string) => {
    if (childId === selectedChildId) return;
    setSelectedChildId(childId);

    const cached = planningCache.current[childId];
    if (cached) {
      setSessions(cached.sessions);
      setClassName(cached.className);
      setLoading(false);
    } else {
      setSessions([]);
      setLoading(true);
    }
  };

  useEffect(() => {
    if (!selectedChildId) return;

    let isMounted = true;
    const cached = planningCache.current[selectedChildId];
    if (cached) {
      setSessions(cached.sessions);
      setClassName(cached.className);
      setLoading(false);
    } else {
      setLoading(true);
    }

    fetchChildPlanningAndAttendanceAction(selectedChildId)
      .then((res) => {
        if (!isMounted) return;
        if (res.success) {
          const list = res.sessions || [];
          const cls = res.className || "Classe";
          setSessions(list);
          setClassName(cls);
          planningCache.current[selectedChildId] = { sessions: list, className: cls };
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedChildId]);

  // Calculs statistiques d'assiduité
  const endedSessions = sessions.filter((s) => s.status === "ENDED");
  const attendedSessionsCount = endedSessions.filter((s) => s.attendance?.present).length;
  const absentSessionsCount = endedSessions.filter((s) => s.attendance && !s.attendance.present).length;
  const attendanceRate =
    endedSessions.length > 0
      ? Math.round((attendedSessionsCount / endedSessions.length) * 100)
      : activeChild?.attendanceRate || 100;

  const filteredSessions = sessions.filter((s) => {
    // Filtre texte
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = s.title?.toLowerCase().includes(q);
      const matchSub = s.subject?.name?.toLowerCase().includes(q);
      const matchProf = `${s.teacher?.firstName || ""} ${s.teacher?.lastName || ""}`.toLowerCase().includes(q);
      if (!matchTitle && !matchSub && !matchProf) return false;
    }

    // Filtre statut
    if (filter === "replays") return !!s.replayUrl;
    if (filter === "live") return s.status === "in_progress";
    if (filter === "present") return s.attendance?.present;
    if (filter === "absences") return s.status === "ENDED" && s.attendance && !s.attendance.present;
    return true;
  });

  const [planningTab, setPlanningTab] = useState<"courses" | "presences" | "meetings" | "history">("courses");
  const [presenceStatusFilter, setPresenceStatusFilter] = useState<"ALL" | "PRESENT" | "RETARD" | "ABSENT">("ALL");
  const [historySearch, setHistorySearch] = useState("");

  const handleSelectPlanningTab = (tab: "courses" | "presences" | "meetings" | "history") => {
    setPlanningTab(tab);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("parent_planning_tab", tab);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tab);
        window.history.replaceState({}, "", url.toString());
      } catch (e) {}
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get("tab");
      if (urlTab === "meetings" || urlTab === "courses" || urlTab === "presences" || urlTab === "history") {
        setPlanningTab(urlTab);
      } else {
        const saved = localStorage.getItem("parent_planning_tab");
        if (saved === "meetings" || saved === "courses" || saved === "presences" || saved === "history") {
          setPlanningTab(saved as "courses" | "presences" | "meetings" | "history");
        }
      }
    }
  }, []);

  const pastHistorySessions = useMemo(() => {
    const nowMs = Date.now();
    return sessions
      .filter((s) => s.status === "ENDED" || (s.endTime && new Date(s.endTime).getTime() < nowMs))
      .filter((s) => {
        if (!historySearch.trim()) return true;
        const q = historySearch.toLowerCase();
        return (
          (s.title || "").toLowerCase().includes(q) ||
          (s.subject?.name || "").toLowerCase().includes(q) ||
          `${s.teacher?.firstName || ""} ${s.teacher?.lastName || ""}`.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());
  }, [sessions, historySearch]);

  const childPresenceRows = useMemo(() => {
    return sessions
      .filter((s) => s.attendance)
      .map((s) => {
        const rawStatus =
          s.attendance?.status ||
          (s.attendance?.present ? "PRESENT" : "ABSENT");
        return {
          id: s.id,
          sessionTitle: s.title || "Séance",
          subjectName: s.subject?.name || "—",
          className: className || s.subject?.className || "—",
          personName: `${activeChild?.firstName || ""} ${activeChild?.lastName || ""}`.trim(),
          teacherName: s.teacher
            ? `${s.teacher.firstName || ""} ${s.teacher.lastName || ""}`.trim()
            : "—",
          sessionDate: s.startTime,
          status: rawStatus,
          note: s.attendance?.note || "",
        };
      })
      .filter((row) =>
        presenceStatusFilter === "ALL" ? true : row.status === presenceStatusFilter
      );
  }, [sessions, className, activeChild, presenceStatusFilter]);

  const childLateCount = sessions.filter(
    (s) => s.attendance?.status === "RETARD"
  ).length;

  const liveMeetingsCount = meetings.filter((m) => m.status === "LIVE").length;
  const liveCoursesCount = sessions.filter((s) => s.status === "in_progress" || s.status === "LIVE").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header avec sélecteur d'enfant */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-navy/5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark font-bold text-xs uppercase tracking-wider mb-1">
            <Calendar className="w-3.5 h-3.5 text-turquoise" />
            Emploi du Temps, Présences &amp; Visioconférences
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Planning &amp; Assiduité de {activeChild?.firstName || "votre enfant"}
          </h1>
          <p className="text-xs sm:text-sm text-navy/60">
            Consultez les cours de votre enfant, les feuilles d&apos;émargement et participez aux visioconférences de l&apos;école.
          </p>
        </div>

        <ParentChildSelector
          childrenList={childrenList}
          selectedChildId={selectedChildId}
          onSelectChild={handleSelectChild}
          isLoading={loading}
        />
      </div>

      {/* 3 TABS CLAIRS : EMPLOI DU TEMPS | PRÉSENCES | VISIOCONFÉRENCES */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          onClick={() => handleSelectPlanningTab("courses")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            planningTab === "courses"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-turquoise/20"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Calendar className={`w-4 h-4 ${planningTab === "courses" ? "text-orange" : "text-navy/40"}`} />
          <span>1. Emploi du temps de {activeChild?.firstName || "l'élève"}</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "courses" ? "bg-orange/15 text-orange" : "bg-navy/10 text-navy/60"
            }`}
          >
            {loading ? "..." : sessions.length}
          </span>
          {liveCoursesCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-orange animate-ping" />
          )}
        </button>

        <button
          onClick={() => handleSelectPlanningTab("presences")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            planningTab === "presences"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-emerald-300/60"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <UserCheck className={`w-4 h-4 ${planningTab === "presences" ? "text-emerald-600" : "text-navy/40"}`} />
          <span>2. Présences de {activeChild?.firstName || "l'élève"}</span>
          {absentSessionsCount > 0 ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-100 text-red-700">
              {absentSessionsCount} abs.
            </span>
          ) : (
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                planningTab === "presences" ? "bg-emerald-100 text-emerald-700" : "bg-navy/10 text-navy/60"
              }`}
            >
              {attendedSessionsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => handleSelectPlanningTab("meetings")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            planningTab === "meetings"
              ? "bg-gradient-to-r from-purple-900 to-indigo-900 text-white shadow-md shadow-purple-900/20"
              : "text-purple-900/70 hover:text-purple-950 hover:bg-purple-50"
          }`}
        >
          <Video className={`w-4 h-4 ${planningTab === "meetings" ? "text-purple-300" : "text-purple-600"}`} />
          <span>3. Visioconférences</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "meetings" ? "bg-white/20 text-white" : "bg-purple-100 text-purple-800"
            }`}
          >
            {meetings.length}
          </span>
          {liveMeetingsCount > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-orange animate-ping" />
          )}
        </button>

        <button
          onClick={() => handleSelectPlanningTab("history")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            planningTab === "history"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-navy/15"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Clock className={`w-4 h-4 ${planningTab === "history" ? "text-navy" : "text-navy/40"}`} />
          <span>4. Historique</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "history" ? "bg-navy/10 text-navy" : "bg-navy/10 text-navy/60"
            }`}
          >
            {pastHistorySessions.length}
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* ONGLET 4 : HISTORIQUE DES ENSEIGNEMENTS TERMINÉS          */}
      {/* ========================================================= */}
      {planningTab === "history" && (
        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-xs space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-navy">
                Historique des séances terminées de {activeChild?.firstName || "votre enfant"}
              </h2>
              <p className="text-xs text-navy/50">
                Retrouvez tous les cours passés, le statut de présence et les replays disponibles.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-navy/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Filtrer matière, prof..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:border-turquoise"
              />
            </div>
          </div>

          {pastHistorySessions.length === 0 ? (
            <p className="text-xs text-navy/50 text-center py-10 bg-slate-50 border border-dashed border-navy/15 rounded-2xl">
              Aucune séance terminée enregistrée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-navy/5 border border-navy/10 rounded-2xl overflow-hidden">
              {pastHistorySessions.map((sess) => {
                const status = sess.attendance?.status || (sess.attendance ? (sess.attendance.present ? "PRESENT" : "ABSENT") : null);
                return (
                  <div
                    key={sess.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-navy">{sess.title}</span>
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-dark text-[10px] font-bold">
                          {sess.subject?.name || "Matière"}
                        </span>
                        {status && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                              status === "PRESENT"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : status === "RETARD"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {status}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-navy/55">
                        {sess.startTime
                          ? new Date(sess.startTime).toLocaleDateString("fr-FR", {
                              weekday: "long",
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            })
                          : "—"}
                        {sess.teacher
                          ? ` • ${sess.teacher.firstName || ""} ${sess.teacher.lastName || ""}`.trim()
                          : ""}
                      </div>
                    </div>
                    {sess.replayUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedReplaySession(sess)}
                        className="px-3 py-1.5 rounded-xl bg-turquoise/10 hover:bg-turquoise/20 text-teal-dark text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Voir le Replay
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* ONGLET 2 : PRÉSENCES & ABSENCES DE L'ENFANT               */}
      {/* ========================================================= */}
      {planningTab === "presences" && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Compteurs simples & rassurants (pas de % anxiogène) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-emerald-50/60 p-5 rounded-3xl border border-emerald-200 shadow-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-emerald-700">Séances présent</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-800">{attendedSessionsCount}</div>
              <p className="text-[11px] text-emerald-700/80">Pointages validés</p>
            </div>

            <div className="bg-amber-50/60 p-5 rounded-3xl border border-amber-200 shadow-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-amber-700">Retards</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-3xl font-black text-amber-800">{childLateCount}</div>
              <p className="text-[11px] text-amber-700/80">
                {childLateCount === 0 ? "Aucun retard enregistré" : "À surveiller"}
              </p>
            </div>

            <div
              className={`p-5 rounded-3xl border shadow-xs space-y-1 ${
                absentSessionsCount > 0
                  ? "bg-red-50/60 border-red-200"
                  : "bg-white border-navy/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-black uppercase ${
                    absentSessionsCount > 0 ? "text-red-700" : "text-navy/60"
                  }`}
                >
                  Absences
                </span>
                {absentSessionsCount > 0 ? (
                  <XCircle className="w-4 h-4 text-red-500" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
              </div>
              <div
                className={`text-3xl font-black ${
                  absentSessionsCount > 0 ? "text-red-700" : "text-navy"
                }`}
              >
                {absentSessionsCount}
              </div>
              <p
                className={`text-[11px] ${
                  absentSessionsCount > 0 ? "text-red-700/80" : "text-navy/50"
                }`}
              >
                {absentSessionsCount === 0
                  ? "Aucune absence enregistrée"
                  : "Rattrapage disponible en replay"}
              </p>
            </div>
          </div>

          {/* Barre de filtre + export PDF */}
          <div className="bg-white rounded-3xl p-5 border border-navy/5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "ALL", label: "Toutes" },
                    { key: "PRESENT", label: "Présent" },
                    { key: "RETARD", label: "Retards" },
                    { key: "ABSENT", label: "Absences" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPresenceStatusFilter(tab.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      presenceStatusFilter === tab.key
                        ? "bg-navy text-white shadow-xs"
                        : "bg-blue-vlight/60 text-navy/70 hover:text-navy"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs font-bold text-navy/50">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-turquoise" />
                Chargement des présences...
              </div>
            ) : childPresenceRows.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/70 mx-auto" />
                <div className="text-sm font-black text-navy">Aucun pointage à afficher</div>
                <p className="text-xs text-navy/50">
                  Les présences et absences de {activeChild?.firstName || "votre enfant"} apparaîtront ici dès qu&apos;une séance sera émargée.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-navy/10 rounded-2xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                      <th className="py-3 px-4">Séance / Matière</th>
                      <th className="py-3 px-4">Enseignant</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/5 text-xs">
                    {childPresenceRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-navy">{row.sessionTitle}</div>
                          <div className="text-[11px] text-navy/50">
                            {row.subjectName}{row.note ? ` • ${row.note}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-navy/70">{row.teacherName}</td>
                        <td className="py-3 px-4 text-navy/70">
                          {row.sessionDate
                            ? new Date(row.sessionDate).toLocaleDateString("fr-FR", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                              row.status === "PRESENT"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : row.status === "RETARD"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : row.status === "ABSENT"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-sky-50 text-sky-700 border-sky-200"
                            }`}
                          >
                            {row.status === "PRESENT"
                              ? "PRÉSENT"
                              : row.status === "RETARD"
                              ? "RETARD"
                              : row.status === "ABSENT"
                              ? "ABSENT"
                              : row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ONGLET 1 : EMPLOI DU TEMPS & REPLAYS DE L'ENFANT         */}
      {/* ========================================================= */}
      {planningTab === "courses" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Barre de Filtres & Bascule de Vue (sans débordement) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-navy/5 shadow-xs">
            {/* Filtres par statut */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setFilter("all")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filter === "all"
                    ? "bg-navy text-white shadow-xs"
                    : "bg-blue-vlight/50 text-navy/60 hover:bg-navy/5"
                }`}
              >
                Tous ({loading ? "..." : sessions.length})
              </button>
              <button
                onClick={() => setFilter("replays")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  filter === "replays"
                    ? "bg-turquoise text-white shadow-xs"
                    : "bg-turquoise/10 text-teal-dark hover:bg-turquoise/20"
                }`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Replays ({loading ? "..." : sessions.filter((s) => s.replayUrl).length})</span>
              </button>
              <button
                onClick={() => setFilter("live")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  filter === "live"
                    ? "bg-orange text-white shadow-xs"
                    : "bg-orange/10 text-orange hover:bg-orange/20"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-orange animate-ping" />
                <span>En Direct ({loading ? "..." : sessions.filter((s) => s.status === "LIVE").length})</span>
              </button>
            </div>

            {/* Bascule simple : Emploi du Temps vs Cartes */}
            <div className="flex items-center gap-1.5 shrink-0 bg-blue-vlight/60 p-1 rounded-xl border border-navy/5 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setViewMode("timetable")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "timetable"
                    ? "bg-white text-navy shadow-xs font-black"
                    : "text-navy/50 hover:text-navy"
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-teal-dark" />
                <span>Emploi du Temps</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-navy shadow-xs font-black"
                    : "text-navy/50 hover:text-navy"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Vue Cartes</span>
              </button>
            </div>
          </div>

          {/* Recherche textuelle */}
          <div className="relative">
            <Search className="w-4 h-4 text-navy/40 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher une séance de cours, un professeur, une matière..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-navy/5 rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise focus:bg-white outline-none shadow-xs"
            />
          </div>

          {/* 📋 SECTION PRINCIPALE : VUE FEUILLE D'ÉMARGEMENT OU CARTES */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-24 bg-navy/10 rounded-md" />
                    <div className="h-4 w-16 bg-navy/10 rounded-md" />
                  </div>
                  <div className="h-5 w-48 bg-navy/10 rounded-md" />
                  <div className="h-4 w-32 bg-navy/10 rounded-md" />
                </div>
              ))}
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-2">
              <Calendar className="w-10 h-10 text-navy/30 mx-auto" />
              <h3 className="text-sm font-bold text-navy">Aucun cours trouvé dans cette catégorie</h3>
              <p className="text-xs text-navy/50">Modifiez les filtres pour voir les autres cours.</p>
            </div>
          ) : viewMode === "timetable" ? (
            /* VUE EMPLOI DU TEMPS FIGMA */
            <WeeklyTimetable
              title={`Emploi du temps de ${activeChild.firstName}`}
              subtitle={`Semaine de cours de ${activeChild.firstName} ${activeChild.lastName} (${activeChild.className || className})`}
              sessions={effectiveSessions}
              role="PARENT"
              isEditable={false}
              onWatchReplay={(sess) => setSelectedReplaySession(sess)}
            />
          ) : (
            /* VUE CARTES DE COURS */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSessions.map((sess) => {
                const startDate = new Date(sess.startTime);
                const endDate = new Date(sess.endTime);
                const isLive = sess.status === "in_progress";
                const isEnded = sess.status === "ENDED";
                const hasAttendance = sess.attendance !== null && sess.attendance !== undefined;
                const isPresent = sess.attendance?.present;

                return (
                  <div
                    key={sess.id}
                    className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                          {sess.subject?.name}
                        </span>

                        {/* Statut du cours */}
                        {isLive ? (
                          <span className="text-[10px] font-black text-white bg-orange px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> En Direct
                          </span>
                        ) : isEnded ? (
                          <span className="text-[10px] font-bold text-navy/60 bg-navy/5 px-2.5 py-0.5 rounded-full">
                            Terminé
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-teal-dark bg-turquoise/15 px-2.5 py-0.5 rounded-full">
                            Programmé
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-navy text-base mb-2">{sess.title}</h4>

                      <div className="space-y-1.5 text-xs text-navy/60">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-navy/40" />
                          <span>Prof : <strong className="text-navy">{sess.teacher?.firstName} {sess.teacher?.lastName}</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-turquoise" />
                          <span>
                            {startDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} •{" "}
                            {startDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                            {" — "}
                            {endDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>

                      {/* Message de confidentialité pour les cours élèves en direct */}
                      {isLive && (
                        <div className="mt-3 p-3 bg-amber-50/90 rounded-2xl border border-amber-200/60 text-xs space-y-1">
                          <div className="font-bold flex items-center gap-1.5 text-amber-900">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>Cours en direct réservé aux élèves</span>
                          </div>
                          <p className="text-[11px] text-amber-900/80 leading-relaxed">
                            Pour préserver la dynamique de classe et la vie privée des élèves, le flux direct est réservé aux élèves. Le Replay sera accessible dès la fin du cours.
                          </p>
                        </div>
                      )}

                      {/* Statut de présence de l'enfant */}
                      {isEnded && (
                        <div className="mt-4 pt-3 border-t border-navy/5 flex items-center justify-between">
                          <span className="text-[11px] text-navy/50 font-bold">Présence enfant :</span>
                          {hasAttendance ? (
                            isPresent ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Présent(e)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
                                <XCircle className="w-3 h-3 text-red-600" /> Absent(e)
                              </span>
                            )
                          ) : (
                            <span className="text-[11px] text-navy/40 italic">Non émargé</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bouton Replay Vidéo */}
                    <div className="mt-5 pt-3 border-t border-navy/5">
                      {sess.replayUrl ? (
                        <button
                          type="button"
                          onClick={() => setSelectedReplaySession(sess)}
                          className="w-full py-2.5 rounded-xl bg-turquoise hover:bg-turquoise/90 text-white text-xs font-bold shadow-md shadow-turquoise/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          <span>Visionner le Replay Vidéo</span>
                        </button>
                      ) : isLive ? (
                        <div className="text-center text-[11px] font-bold text-orange py-2.5 bg-orange/10 rounded-xl flex items-center justify-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-orange animate-ping" />
                          <span>Cours en cours • Replay disponible après</span>
                        </div>
                      ) : (
                        <div className="text-center text-[11px] text-navy/40 py-2 bg-blue-vlight/50 rounded-xl">
                          {isEnded ? "Replay non disponible" : "Séance à venir"}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* ONGLET 2 : VISIOCONFÉRENCES & RÉUNIONS INSTITUTIONNELLES */}
      {/* ========================================================= */}
      {planningTab === "meetings" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Visioconférence Active en Direct pour le Parent */}
          {activeMeetingSession && (
            <div className="space-y-4 animate-in zoom-in-95">
              <div className="bg-[#2d1b4e] text-white rounded-3xl p-5 flex items-center justify-between shadow-xl border border-purple-500/20">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full bg-purple-400 animate-ping" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full">
                      🔴 Visioconférence des Parents en Direct
                    </span>
                    <h3 className="text-lg font-black text-white mt-1">
                      {activeMeetingSession.title}
                    </h3>
                    <p className="text-xs text-white/60">
                      {activeMeetingSession.description || "Échange en direct avec la direction et l'équipe pédagogique."}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveMeetingSession(null)}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5 text-red-400" />
                  Quitter la réunion
                </button>
              </div>

              <JitsiEmbed
                roomName={activeMeetingSession.roomName}
                displayName={parentDisplayName}
                title={activeMeetingSession.title}
                isTeacher={false}
                onLeave={() => setActiveMeetingSession(null)}
              />
            </div>
          )}

          {!activeMeetingSession && (
            <div className="bg-gradient-to-br from-purple-50 via-indigo-50/40 to-purple-50 rounded-3xl p-5 sm:p-6 border border-purple-200/60 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black shadow-sm">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-navy">
                      Visioconférences &amp; Assemblées des Parents
                    </h2>
                    <p className="text-xs text-navy/60">
                      Participez aux réunions d&apos;information, conseils et échanges avec la direction.
                    </p>
                  </div>
                </div>

                <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
                  {meetings.length} Visioconférence{meetings.length > 1 ? "s" : ""}
                </span>
              </div>

              {meetings.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-purple-100 shadow-xs space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                    <Video className="w-7 h-7" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h3 className="text-sm font-black text-navy">Aucune réunion programmée pour le moment</h3>
                    <p className="text-xs text-navy/60 leading-relaxed">
                      Les invitations aux assemblées générales des parents d&apos;élèves et aux points d&apos;information de la direction apparaîtront ici dès leur programmation.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {meetings.map((m) => {
                    const startDate = new Date(m.startTime);
                    const isLive = m.status === "LIVE";
                    const isEnded = m.status === "ENDED";

                    return (
                      <div
                        key={m.id}
                        className="bg-white rounded-2xl p-5 border border-purple-100 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                              {m.class?.name || "Tous les Parents d'Élèves"}
                            </span>
                            {isLive ? (
                              <span className="text-[10px] font-black uppercase text-white bg-orange px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> EN DIRECT
                              </span>
                            ) : isEnded ? (
                              <span className="text-[10px] font-bold text-navy/50 bg-navy/5 px-2.5 py-0.5 rounded-full">
                                Terminée
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                                Programmée
                              </span>
                            )}
                          </div>

                          <h4 className="font-bold text-navy text-base sm:text-lg leading-snug">{m.title}</h4>
                          {m.description && (
                            <p className="text-xs text-navy/60 line-clamp-2 leading-relaxed">
                              {m.description}
                            </p>
                          )}

                          <div className="space-y-1.5 text-xs text-navy/60 pt-2 border-t border-navy/5">
                            <div className="flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              <span>
                                {startDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à{" "}
                                {startDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-navy/40 shrink-0" />
                              <span>Organisé par : <strong className="text-navy">{getMeetingOrganizerLabel(m)}</strong></span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-navy/5">
                          {isLive ? (
                            <button
                              type="button"
                              onClick={() => setActiveMeetingSession(m)}
                              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-purple-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                            >
                              <Video className="w-4 h-4" />
                              <span>🔴 Rejoindre la Visioconférence en Direct 🎥</span>
                            </button>
                          ) : m.replayUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedReplaySession({
                                  id: m.id,
                                  title: m.title,
                                  replayUrl: m.replayUrl,
                                  subject: {
                                    name: "Visioconférence & Assemblée",
                                    className: m.class?.name || "Parents",
                                  },
                                })
                              }
                              className="w-full py-2.5 rounded-xl bg-turquoise hover:bg-turquoise/90 text-white text-xs font-black shadow-md shadow-turquoise/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Play className="w-4 h-4 fill-white" />
                              <span>Visionner le Replay Vidéo 🍿</span>
                            </button>
                          ) : isEnded ? (
                            <div className="text-center text-[11px] text-navy/40 py-2.5 bg-navy/5 rounded-xl">
                              Réunion terminée • Aucun replay disponible
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveMeetingSession(m)}
                              className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Accéder au salon de réunion</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modale Lecteur Replay Vidéo */}
      {selectedReplaySession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Replay Vidéo de Cours • Espace Parent
                </span>
                <h3 className="text-lg sm:text-xl font-black text-navy">{selectedReplaySession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedReplaySession.subject?.name} • {selectedReplaySession.subject?.className || className}
                </p>
              </div>
              <button
                onClick={() => setSelectedReplaySession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative w-full shadow-lg bg-black">
              <ReplayPlayer
                src={selectedReplaySession.replayUrl}
                title={`${selectedReplaySession.subject?.name} • ${selectedReplaySession.title}`}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-navy/50">
                Vous pouvez revoir ce cours avec votre enfant pour ses révisions.
              </span>
              <button
                onClick={() => setSelectedReplaySession(null)}
                className="bg-navy text-white font-bold text-xs px-6 py-2.5 rounded-xl ml-auto hover:bg-navy/90 transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
