"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Calendar,
  FileCheck,
  GraduationCap,
  Video,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  Play,
  PhoneOff,
  ChevronRight,
  Clock,
  Shield,
  User,
} from "lucide-react";
import StatCard from "@/components/platform/StatCard";
import JitsiEmbed from "@/components/platform/JitsiEmbed";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import { AdminMeeting, Profile } from "@/lib/types";
import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";

interface ProfDashboardClientViewProps {
  teacher: Profile;
  assignedSubjects: any[];
  initialMeetings?: AdminMeeting[];
  directsCount: number;
  devoirsCount: number;
}

export default function ProfDashboardClientView({
  teacher,
  assignedSubjects,
  initialMeetings = [],
  directsCount,
  devoirsCount,
}: ProfDashboardClientViewProps) {
  const [meetings, setMeetings] = useState<AdminMeeting[]>(initialMeetings);
  const [activeMeetingSession, setActiveMeetingSession] = useState<AdminMeeting | null>(null);
  const [selectedMeetingReplay, setSelectedMeetingReplay] = useState<AdminMeeting | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      fetchUserMeetingsAction().then((res) => {
        if (res.success && res.data) setMeetings(res.data);
      });
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  const teacherDisplayName = `Prof. ${teacher.firstName || ""} ${teacher.lastName || ""}`.trim();
  const assignedCount = assignedSubjects.length;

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

  const nextMeeting = meetings.find((m) => m.status === "LIVE") || meetings.find((m) => m.status === "SCHEDULED") || meetings[0];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Espace Enseignant
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Tableau de Bord Professeur
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Gérez vos cours en direct avec vos élèves et accédez aux visioconférences de la direction.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/prof/planning?tab=courses"
            className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md shadow-orange/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Video className="w-4 h-4" />
            Planifier un cours
          </Link>
        </div>
      </div>

      {/* SALON VISIOCONFÉRENCE INSTITUTIONNELLE EN DIRECT SUR DASHBOARD */}
      {activeMeetingSession && (
        <div className="space-y-4 animate-in zoom-in-95">
          <div className="bg-[#2d1b4e] text-white rounded-3xl p-5 flex items-center justify-between shadow-xl border border-purple-500/20">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-purple-400 animate-ping" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full">
                  🔴 Visioconférence Institutionnelle en Direct
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  {activeMeetingSession.title}
                </h3>
                <p className="text-xs text-white/60">
                  {activeMeetingSession.description || "Échange officiel avec l'équipe pédagogique et la direction"}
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
            displayName={teacherDisplayName}
            title={activeMeetingSession.title}
            isTeacher={true}
            onLeave={() => setActiveMeetingSession(null)}
          />
        </div>
      )}

      {/* BANNIÈRE PROÉMINENTE : VISIOCONFÉRENCE DE DIRECTION */}
      {!activeMeetingSession && nextMeeting && (
        <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 rounded-3xl p-5 sm:p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5 border border-purple-500/20">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 text-white flex items-center justify-center font-black shrink-0 shadow-inner">
              <Shield className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider bg-purple-500/30 text-purple-200 px-2.5 py-0.5 rounded-full">
                  Visioconférence &amp; Conseil Direction
                </span>
                {nextMeeting.status === "LIVE" ? (
                  <span className="text-[10px] font-black uppercase text-white bg-orange px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> EN DIRECT
                  </span>
                ) : nextMeeting.status === "ENDED" ? (
                  <span className="text-[10px] font-bold text-white/50 bg-white/10 px-2 py-0.5 rounded-full">
                    Terminée
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-teal-200 bg-teal-500/20 px-2 py-0.5 rounded-full">
                    Programmée
                  </span>
                )}
              </div>

              <h3 className="text-base sm:text-lg font-black text-white">
                {nextMeeting.title}
              </h3>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-white/70 mt-1">
                <p className="flex items-center gap-1.5" suppressHydrationWarning>
                  <Clock className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  <span suppressHydrationWarning>
                    {new Date(nextMeeting.startTime).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à {new Date(nextMeeting.startTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  <span>
                    Organisé par : <strong className="text-white font-bold">{getMeetingOrganizerLabel(nextMeeting)}</strong>
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {nextMeeting.status === "LIVE" ? (
              <button
                type="button"
                onClick={() => setActiveMeetingSession(nextMeeting)}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-orange hover:bg-orange/90 text-white text-xs font-black shadow-lg shadow-orange/30 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
              >
                <Video className="w-4 h-4" />
                <span>🔴 Rejoindre le Direct 🎥</span>
              </button>
            ) : nextMeeting.replayUrl ? (
              <button
                type="button"
                onClick={() => setSelectedMeetingReplay(nextMeeting)}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-turquoise hover:bg-turquoise/90 text-white text-xs font-black shadow-lg shadow-turquoise/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>🎬 Visionner le Replay Vidéo 🍿</span>
              </button>
            ) : (
              <Link
                href="/prof/planning?tab=meetings"
                className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-white/10"
              >
                <span>Accéder aux réunions Direction</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Directs Prévus"
          value={directsCount}
          subtitle="Séances avec vos élèves"
          icon={Calendar}
          color="turquoise"
          badge="Live"
        />
        <StatCard
          title="Visioconférences Direction"
          value={meetings.length}
          subtitle="Conseils & réunions officielles"
          icon={Shield}
          color="purple"
          badge="Direction"
        />
        <StatCard
          title="Devoirs à Corriger"
          value={devoirsCount}
          subtitle="Copies en attente de note"
          icon={FileCheck}
          color="orange"
          badge="Évaluation"
        />
      </div>

      {/* Mes Matières & Groupes Assignés */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-navy flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-turquoise" />
            Mes Matières Assignées ({assignedCount})
          </h3>
        </div>

        {assignedCount === 0 ? (
          <div className="text-center py-6 text-xs text-navy/40 bg-blue-vlight/40 rounded-2xl p-4">
            Aucune matière ne vous a encore été assignée par l&apos;administrateur.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {assignedSubjects.map((item: any, idx: number) => {
              const sub = item.subjects;
              const cls = sub?.classes;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-blue-vlight/40 border border-navy/5 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-teal-dark bg-teal-50 px-2 py-0.5 rounded-full">
                      {cls?.name || "Classe"}
                    </span>
                    <h4 className="font-bold text-navy text-sm mt-2">{sub?.name}</h4>
                  </div>
                  <div className="mt-3 text-[11px] text-navy/50">
                    {sub?.isMandatory ? "Socle Obligatoire" : "Matière Optionnelle"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modules d'accès rapide (Conception Claire : Mes Cours vs Réunions Direction vs Devoirs) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Module 1 : Cours & Directs Élèves */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-orange/10 text-orange flex items-center justify-center mb-4">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-navy mb-1.5">Mes Cours en Direct</h3>
            <p className="text-xs text-navy/60 leading-relaxed mb-6">
              Planifiez vos séances de cours, lancez vos classes virtuelles Jitsi Meet et effectuez l&apos;émargement en temps réel.
            </p>
          </div>
          <Link
            href="/prof/planning?tab=courses"
            className="inline-flex items-center justify-between text-xs font-bold text-orange hover:text-orange/80 bg-orange/5 hover:bg-orange/10 py-2.5 px-4 rounded-xl transition-colors"
          >
            <span>Accéder à mes cours</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Module 2 : Visioconférences Direction */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-purple-100/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-navy mb-1.5">Réunions de Direction</h3>
            <p className="text-xs text-navy/60 leading-relaxed mb-6">
              Participez aux conseils pédagogiques, réunions de rentrée et assemblées générales organisées par la Direction.
            </p>
          </div>
          <Link
            href="/prof/planning?tab=meetings"
            className="inline-flex items-center justify-between text-xs font-bold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 py-2.5 px-4 rounded-xl transition-colors"
          >
            <span>Voir les réunions Direction ({meetings.length})</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Module 3 : Devoirs & Notations */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-turquoise/10 text-turquoise flex items-center justify-center mb-4">
              <FileCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-navy mb-1.5">Devoirs &amp; Corrections</h3>
            <p className="text-xs text-navy/60 leading-relaxed mb-6">
              Publiez des devoirs, consultez les copies rendues par les élèves, notez sur 20 et rédigez vos commentaires.
            </p>
          </div>
          <Link
            href="/prof/devoirs"
            className="inline-flex items-center justify-between text-xs font-bold text-turquoise hover:text-turquoise/80 bg-turquoise/5 hover:bg-turquoise/10 py-2.5 px-4 rounded-xl transition-colors"
          >
            <span>Gérer les devoirs</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Modale Lecteur Replay Réunion pour le Professeur */}
      {selectedMeetingReplay && selectedMeetingReplay.replayUrl && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                  Replay Visioconférence • Espace Enseignant
                </span>
                <h3 className="text-lg sm:text-xl font-black text-navy">{selectedMeetingReplay.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedMeetingReplay.description || "Enregistrement de la visioconférence officielle"}
                </p>
              </div>
              <button
                onClick={() => setSelectedMeetingReplay(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative w-full shadow-lg bg-black">
              <ReplayPlayer
                src={selectedMeetingReplay.replayUrl}
                title={selectedMeetingReplay.title}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-navy/50">
                Organisé par : <strong>{getMeetingOrganizerLabel(selectedMeetingReplay)}</strong>
              </span>
              <button
                onClick={() => setSelectedMeetingReplay(null)}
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
