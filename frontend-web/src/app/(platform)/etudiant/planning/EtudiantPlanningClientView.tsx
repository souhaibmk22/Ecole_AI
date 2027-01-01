"use client";

import { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  Video,
  Clock,
  User,
  GraduationCap,
  Sparkles,
  Play,
  AlertCircle,
  CheckCircle2,
  PhoneOff,
} from "lucide-react";
import { LiveSession, Profile } from "@/lib/types";
import JitsiEmbed from "@/components/platform/JitsiEmbed";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import WeeklyTimetable from "@/components/platform/WeeklyTimetable";
import { markStudentAutoPresentAction, fetchStudentLiveSessionsAction } from "@/app/(platform)/prof/planning/actions";

interface EtudiantPlanningClientViewProps {
  student: Profile;
  initialSessions: LiveSession[];
  hasEnrolledClass: boolean;
}

export default function EtudiantPlanningClientView({
  student,
  initialSessions,
  hasEnrolledClass,
}: EtudiantPlanningClientViewProps) {
  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);
  const [joinedSession, setJoinedSession] = useState<LiveSession | null>(null);
  const [selectedReplaySession, setSelectedReplaySession] = useState<LiveSession | null>(null);

  const studentFullName = student.firstName && student.lastName
    ? `${student.firstName} ${student.lastName}`
    : student.email || "Élève";

  // Revalidation des cours en direct à la reconnexion
  useEffect(() => {
    let hiddenSince = 0;

    const handleOnline = () => {
      fetchStudentLiveSessionsAction().then((res) => {
        if (res.success && res.data) setSessions(res.data);
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - hiddenSince > 120000) {
          fetchStudentLiveSessionsAction().then((res) => {
            if (res.success && res.data) setSessions(res.data);
          });
        }
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const handleJoinSession = (sess: LiveSession) => {
    setJoinedSession(sess);
    // Inscription automatique de présence en base de données
    markStudentAutoPresentAction(sess.id);
  };

  const [activeTab, setActiveTab] = useState<"schedule" | "replays" | "history">("schedule");
  const pastSessions = sessions
    .filter((s) => s.status === "ENDED" || (s.endTime && new Date(s.endTime).getTime() < Date.now()))
    .sort((a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("all");

  const replaysList = sessions.filter((s) => !!s.replayUrl);

  // Matières uniques pour les filtres
  const uniqueSubjects = Array.from(
    new Set(replaysList.map((s) => s.subject?.name).filter(Boolean))
  ) as string[];

  const filteredReplays = replaysList.filter((s) => {
    if (selectedSubjectFilter === "all") return true;
    return s.subject?.name === selectedSubjectFilter;
  });

  return (
    <div className="space-y-8">
      {/* Header Cartouche Propre & Solide */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 text-sky-900 text-xs font-black uppercase tracking-wider mb-2 border border-sky-300/60">
            <Video className="w-3.5 h-3.5 text-sky-600" />
            Classe Virtuelle en Ligne
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Planning &amp; Cours en Direct
          </h1>
          <p className="text-sm text-navy/90 font-bold mt-1.5 max-w-2xl leading-relaxed">
            Rejoignez vos cours en direct avec vos professeurs et révisez grâce aux replays vidéos.
          </p>
        </div>

        {/* Tabs switcher solide */}
        {!joinedSession && (
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-navy/10 shadow-xs self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("schedule")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === "schedule"
                  ? "bg-navy text-white shadow-sm"
                  : "text-navy/70 hover:text-navy hover:bg-white"
              }`}
            >
              📅 Emploi du Temps &amp; Directs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("replays")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "replays"
                  ? "bg-turquoise text-white shadow-sm"
                  : "text-navy/70 hover:text-navy hover:bg-white"
              }`}
            >
              🎬 Replays Vidéos ({replaysList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "history"
                  ? "bg-navy text-white shadow-sm"
                  : "text-navy/70 hover:text-navy hover:bg-white"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Historique ({pastSessions.length})
            </button>
          </div>
        )}
      </div>

      {/* TAB HISTORIQUE DES SÉANCES TERMINÉES */}
      {!joinedSession && activeTab === "history" && (
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-black text-navy">Historique de mes enseignements terminés</h2>
            <p className="text-xs text-navy/60">
              Retrouvez toutes vos séances passées et accédez aux replays si disponibles.
            </p>
          </div>
          {pastSessions.length === 0 ? (
            <p className="text-xs text-navy/50 text-center py-10 bg-slate-50 border border-dashed border-navy/15 rounded-2xl">
              Aucune séance terminée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-navy/5 border border-navy/10 rounded-2xl overflow-hidden">
              {pastSessions.map((sess) => (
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
                      Replay
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SALLE DE COURS LIVE REJOINTE (JITSI EMBED) */}
      {joinedSession && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-orange to-turquoise text-white rounded-3xl p-5 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-white animate-ping" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-white/80">
                  En Direct Maintenant
                </span>
                <h3 className="text-lg font-black text-white">
                  {joinedSession.subject?.name} — {joinedSession.title}
                </h3>
              </div>
            </div>

            <button
              onClick={() => setJoinedSession(null)}
              className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              Quitter la classe
            </button>
          </div>

          <JitsiEmbed
            roomName={joinedSession.roomName}
            displayName={studentFullName}
            title={`${joinedSession.subject?.name} • ${joinedSession.title}`}
            isTeacher={false}
            onLeave={() => setJoinedSession(null)}
          />
        </div>
      )}

      {/* TAB 2 : MÉDIATHÈQUE DES REPLAYS */}
      {!joinedSession && activeTab === "replays" && (
        <div className="space-y-6">
          {/* Subject Filter Tabs */}
          {uniqueSubjects.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedSubjectFilter("all")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  selectedSubjectFilter === "all"
                    ? "bg-navy text-white shadow-sm"
                    : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
                }`}
              >
                Toutes les matières ({replaysList.length})
              </button>
              {uniqueSubjects.map((subName) => (
                <button
                  key={subName}
                  onClick={() => setSelectedSubjectFilter(subName)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    selectedSubjectFilter === subName
                      ? "bg-turquoise text-white shadow-sm"
                      : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
                  }`}
                >
                  {subName} ({replaysList.filter((s) => s.subject?.name === subName).length})
                </button>
              ))}
            </div>
          )}

          {filteredReplays.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-turquoise/10 text-turquoise flex items-center justify-center mx-auto">
                <Video className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-navy">Aucun replay disponible</h3>
              <p className="text-sm text-navy/60 max-w-md mx-auto">
                Les enregistrements vidéo des cours apparaîtront ici dès que vos professeurs les auront publiés.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredReplays.map((sess) => {
                const startDateObj = new Date(sess.startTime);
                const teacherName = sess.teacher
                  ? `${sess.teacher.firstName} ${sess.teacher.lastName}`
                  : "Professeur";

                return (
                  <div
                    key={sess.id}
                    className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                          {sess.subject?.name}
                        </span>

                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-turquoise/15 text-teal-dark flex items-center gap-1">
                          <Play className="w-3 h-3 fill-turquoise" /> Vidéo HD
                        </span>
                      </div>

                      <h4 className="font-bold text-navy text-base mb-2">{sess.title}</h4>

                      <div className="space-y-1.5 text-xs text-navy/60">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-navy/40" />
                          <span>Prof : <strong className="text-navy">{teacherName}</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="w-3.5 h-3.5 text-orange" />
                          <span>
                            {startDateObj.toLocaleDateString("fr-FR", {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-navy/5">
                      <button
                        onClick={() => setSelectedReplaySession(sess)}
                        className="w-full bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-turquoise/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        Visionner le Replay
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 1 : EMPLOI DU TEMPS & DIRECTS */}
      {!joinedSession && activeTab === "schedule" && (
        <div className="space-y-6">
          {/* VUE COMPLÉMENTAIRE : DIRECTS EN COURS OU À VENIR */}
          {sessions.length > 0 && (
            <div className="pt-4 space-y-4">
              <h3 className="text-base font-black text-navy flex items-center gap-2">
                <Video className="w-4 h-4 text-turquoise" />
                <span>Tous mes cours de la semaine ({sessions.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sessions.map((sess) => {
                const startDateObj = new Date(sess.startTime);
                const endDateObj = new Date(sess.endTime);
                const isLive = sess.status === "LIVE";
                const isEnded = sess.status === "ENDED";
                const teacherName = sess.teacher
                  ? `${sess.teacher.firstName} ${sess.teacher.lastName}`
                  : "Professeur";

                return (
                  <div
                    key={sess.id}
                    className={`rounded-3xl p-6 border transition-all flex flex-col justify-between ${
                      isLive
                        ? "bg-white border-2 border-orange shadow-xl shadow-orange/15"
                        : "bg-white border border-navy/10 shadow-sm hover:shadow-md"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/50">
                          {sess.subject?.name}
                        </span>

                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                            isLive
                              ? "bg-orange text-white animate-pulse"
                              : isEnded
                              ? "bg-navy/10 text-navy/70 font-bold"
                              : "bg-blue-100 text-sky-900 font-bold"
                          }`}
                        >
                          {isLive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                          {isLive ? "En direct" : isEnded ? "Terminé" : "Programmé"}
                        </span>
                      </div>

                      <h4 className="font-black text-navy text-base mb-2">{sess.title}</h4>

                      <div className="space-y-1.5 text-xs text-navy/80 font-medium">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-navy/60 shrink-0" />
                          <span>Prof : <strong className="text-navy font-black">{teacherName}</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="w-3.5 h-3.5 text-orange shrink-0" />
                          <span className="font-bold text-navy/90">
                            {startDateObj.toLocaleDateString("fr-FR", {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-turquoise" />
                          <span>
                            {startDateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                            {" — "}
                            {endDateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-navy/5 space-y-2">
                      {isLive ? (
                        <button
                          onClick={() => handleJoinSession(sess)}
                          className="w-full bg-orange hover:bg-orange/90 text-white font-black text-xs py-3.5 rounded-xl shadow-lg shadow-orange/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          Rejoindre le direct maintenant !
                        </button>
                      ) : sess.replayUrl ? (
                        <div className="space-y-2">
                          <button
                            onClick={() => setSelectedReplaySession(sess)}
                            className="w-full bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-turquoise/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Play className="w-4 h-4 fill-white" />
                            🎬 Visionner le Replay Vidéo
                          </button>
                          <div className="text-[10px] text-center font-bold text-teal-dark flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-turquoise" /> Enregistrement disponible
                          </div>
                        </div>
                      ) : isEnded ? (
                        <div className="w-full text-center text-xs text-navy/40 font-bold py-2.5 bg-blue-vlight rounded-xl">
                          Séance terminée
                        </div>
                      ) : (
                        <div className="w-full text-center text-xs text-navy/50 font-bold py-2.5 bg-blue-vlight rounded-xl flex items-center justify-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-turquoise" />
                          Démarre à {startDateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

          {/* GRILLE HEBDOMADAIRE OFFICIELLE FIGMA */}
          <WeeklyTimetable
            title="Mon emploi du temps"
            subtitle="Consultez votre semaine de cours et rejoignez vos classes en direct"
            sessions={sessions}
            role="ETUDIANT"
            isEditable={false}
            onJoinSession={(sess) => {
              setJoinedSession(sess);
              markStudentAutoPresentAction(sess.id).catch(() => {});
            }}
            onWatchReplay={(sess) => setSelectedReplaySession(sess)}
          />

      </div>
    )}

      {/* MODALE : Lecteur Replay Vidéo pour l'élève */}
      {selectedReplaySession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Replay Vidéo de Cours
                </span>
                <h3 className="text-lg sm:text-xl font-black text-navy">{selectedReplaySession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedReplaySession.subject?.name} • {selectedReplaySession.subject?.className}
                </p>
              </div>
              <button
                onClick={() => setSelectedReplaySession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative w-full shadow-lg bg-black">
              {selectedReplaySession.replayUrl ? (
                <ReplayPlayer
                  src={selectedReplaySession.replayUrl}
                  title={`${selectedReplaySession.subject?.name} • ${selectedReplaySession.title}`}
                />
              ) : (
                <div className="text-center p-6 text-white text-xs bg-navy w-full h-full flex items-center justify-center">
                  Replay non disponible pour le moment.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-navy/50">
                Visionnage en streaming sécurisé pour vos révisions.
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
