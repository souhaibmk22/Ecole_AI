"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar as CalendarIcon,
  Video,
  Clock,
  User,
  Users,
  CheckCircle2,
  XCircle,
  Plus,
  Play,
  PhoneOff,
  Sparkles,
  BookOpen,
  GraduationCap,
  Shield,
  X,
  Check,
  Loader2,
  Edit3,
  Trash2,
  Search,
  Filter,
  Calendar,
} from "lucide-react";
import { LiveSession, SubjectItem, Profile, AdminMeeting } from "@/lib/types";
import JitsiEmbed, { JitsiEmbedHandle } from "@/components/platform/JitsiEmbed";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import WeeklyTimetable from "@/components/platform/WeeklyTimetable";
import { MOCK_CLASSES_LIST, MOCK_ALL_SUBJECTS_LIST } from "@/lib/mock/mockData";
import {
  createLiveSessionAction,
  updateLiveSessionAction,
  deleteLiveSessionAction,
  updateSessionStatusAction,
  saveAttendanceAction,
  fetchLiveAttendanceAction,
  attachReplayUrlAction,
  uploadReplayFileAction,
  fetchTeacherLiveSessionsAction,
  markStudentAutoPresentAction,
  fetchPresentielRosterAction,
  savePresentielAttendanceAction,
  type AttendanceStatusValue,
} from "./actions";
import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";

interface ProfPlanningClientViewProps {
  teacher: Profile;
  assignedSubjects: SubjectItem[];
  initialSessions: LiveSession[];
  initialMeetings?: AdminMeeting[];
}

export default function ProfPlanningClientView({
  teacher,
  assignedSubjects,
  initialSessions,
  initialMeetings = [],
}: ProfPlanningClientViewProps) {
  const searchParams = useSearchParams();
  const [planningTab, setPlanningTab] = useState<"courses" | "meetings">("courses");

  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);
  const [meetings, setMeetings] = useState<AdminMeeting[]>(initialMeetings);
  const [meetingFilter, setMeetingFilter] = useState<"all" | "live" | "scheduled" | "replays">("all");

  const [activeLiveSession, setActiveLiveSession] = useState<LiveSession | null>(
    initialSessions.find((s) => s.status === "LIVE") || null
  );
  const [activeMeetingSession, setActiveMeetingSession] = useState<AdminMeeting | null>(null);
  const [selectedMeetingReplay, setSelectedMeetingReplay] = useState<AdminMeeting | null>(null);

  // Appel pour séances en présentiel
  const [presentielModalSession, setPresentielModalSession] = useState<LiveSession | null>(null);
  const [presentielRoster, setPresentielRoster] = useState<
    Array<{
      studentId: string;
      firstName: string;
      lastName: string;
      pseudo?: string;
      status: AttendanceStatusValue;
      alreadyMarked: boolean;
    }>
  >([]);
  const [loadingPresentielRoster, setLoadingPresentielRoster] = useState(false);
  const [savingPresentiel, setSavingPresentiel] = useState(false);
  const [presentielMarkEnded, setPresentielMarkEnded] = useState(true);
  const [presentielError, setPresentielError] = useState<string | null>(null);
  const [presentielSuccess, setPresentielSuccess] = useState<string | null>(null);

  const handleOpenPresentielRollCall = async (session: LiveSession) => {
    setPresentielModalSession(session);
    setPresentielRoster([]);
    setPresentielError(null);
    setPresentielSuccess(null);
    setPresentielMarkEnded(session.status !== "ENDED");
    setLoadingPresentielRoster(true);
    try {
      const classGroupId =
        (session as any).classGroupId || (session as any).classGroup?.id || null;
      const res = await fetchPresentielRosterAction(session.id, classGroupId);
      if (res.success) {
        setPresentielRoster(res.data);
      } else {
        setPresentielError(res.error || "Impossible de charger la liste des élèves.");
      }
    } catch (err: any) {
      setPresentielError(err?.message || "Erreur lors du chargement de la liste.");
    } finally {
      setLoadingPresentielRoster(false);
    }
  };

  const handleSetPresentielStatus = (studentId: string, status: AttendanceStatusValue) => {
    setPresentielRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status } : row))
    );
  };

  const handleSavePresentielRollCall = async () => {
    if (!presentielModalSession) return;
    setSavingPresentiel(true);
    setPresentielError(null);
    setPresentielSuccess(null);
    try {
      const res = await savePresentielAttendanceAction({
        sessionId: presentielModalSession.id,
        records: presentielRoster.map((r) => ({
          studentId: r.studentId,
          status: r.status,
        })),
        markEnded: presentielMarkEnded && presentielModalSession.status !== "ENDED",
      });
      if (res.success) {
        const nextStatus =
          presentielMarkEnded && presentielModalSession.status !== "ENDED"
            ? ("ENDED" as const)
            : presentielModalSession.status;
        setSessions((prev) =>
          prev.map((s) =>
            s.id === presentielModalSession.id ? { ...s, status: nextStatus } : s
          )
        );
        setPresentielModalSession((prev) => (prev ? { ...prev, status: nextStatus } : null));
        setPresentielSuccess(
          presentielMarkEnded && presentielModalSession.status !== "ENDED"
            ? "✓ Appel validé, votre présence est enregistrée et la séance est marquée Terminée."
            : "✓ Appel enregistré avec succès (votre présence est marquée automatiquement)."
        );
      } else {
        setPresentielError(res.error || "Impossible d'enregistrer l'appel.");
      }
    } catch (err: any) {
      setPresentielError(err?.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSavingPresentiel(false);
    }
  };
  const [profViewMode, setProfViewMode] = useState<"timetable" | "cards" | "history">("timetable");
  const [histClass, setHistClass] = useState("ALL");
  const [histSubject, setHistSubject] = useState("ALL");
  const [histPeriod, setHistPeriod] = useState("ALL");
  const [histApplied, setHistApplied] = useState({ className: "ALL", subject: "ALL", period: "ALL" });

  const pastProfSessions = sessions
    .filter((s) => s.status === "ENDED" || (s.endTime && new Date(s.endTime).getTime() < Date.now()))
    .sort((a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());

  const histClasses = Array.from(
    new Set(pastProfSessions.map((s) => s.className || s.subject?.className).filter(Boolean))
  ) as string[];

  const histSubjectsForClass = Array.from(
    new Set(
      pastProfSessions
        .filter((s) => histClass === "ALL" || (s.className || s.subject?.className) === histClass)
        .map((s) => s.subject?.name)
        .filter(Boolean)
    )
  ) as string[];

  const filteredHistSessions = pastProfSessions.filter((s) => {
    const cls = s.className || s.subject?.className || "";
    if (histApplied.className !== "ALL" && cls !== histApplied.className) return false;
    if (histApplied.subject !== "ALL" && (s.subject?.name || "") !== histApplied.subject) return false;
    if (histApplied.period !== "ALL" && s.startTime) {
      const d = new Date(s.startTime).getTime();
      const now = Date.now();
      const days = (now - d) / 86400000;
      if (histApplied.period === "7D" && days > 7) return false;
      if (histApplied.period === "30D" && days > 30) return false;
      if (histApplied.period === "90D" && days > 90) return false;
    }
    return true;
  });

  const handleSelectPlanningTab = (tab: "courses" | "meetings") => {
    setPlanningTab(tab);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("prof_planning_tab", tab);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tab);
        window.history.replaceState({}, "", url.toString());
      } catch (e) {}
    }
  };

  // Synchronisation dynamique de l'onglet via URL searchParams et localStorage
  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "meetings" || tabParam === "courses") {
      setPlanningTab(tabParam);
    } else if (typeof window !== "undefined") {
      const saved = localStorage.getItem("prof_planning_tab");
      if (saved === "meetings" || saved === "courses") {
        setPlanningTab(saved as "courses" | "meetings");
      }
    }
  }, [searchParams]);

  // Modale de planification de cours
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    assignedSubjects.length > 0 ? assignedSubjects[0].id : ""
  );
  const [title, setTitle] = useState("Séance 1 : Découverte & Fondations");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  // Modale d'édition de séance de cours
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editSessionId, setEditSessionId] = useState("");
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editStartDate, setEditStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [editStartTime, setEditStartTime] = useState("09:00");
  const [editEndTime, setEditEndTime] = useState("10:00");

  // Feuille d'émargement locale
  const [liveStudentsList, setLiveStudentsList] = useState<any[]>([]);
  const [attendanceState, setAttendanceState] = useState<Record<string, boolean>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [attendanceSavedSuccess, setAttendanceSavedSuccess] = useState(false);
  const [endingLive, setEndingLive] = useState(false);
  const [endingStep, setEndingStep] = useState("");
  const [startingSessionId, setStartingSessionId] = useState<string | null>(null);
  const [endLiveToast, setEndLiveToast] = useState<string | null>(null);

  const jitsiRef = useRef<JitsiEmbedHandle>(null);

  // Modale Replay
  const [replayModalSession, setReplayModalSession] = useState<LiveSession | null>(null);
  const [selectedPreviewReplaySession, setSelectedPreviewReplaySession] = useState<LiveSession | null>(null);
  const [replayVideoFile, setReplayVideoFile] = useState<File | null>(null);
  const [replayUrlInput, setReplayUrlInput] = useState("");
  const [uploadingReplay, setUploadingReplay] = useState(false);
  const [replaySuccess, setReplaySuccess] = useState(false);

  // Revalidation des cours & des réunions de direction
  useEffect(() => {
    let hiddenSince = 0;

    const handleOnline = () => {
      fetchTeacherLiveSessionsAction().then((res) => {
        if (res.success && res.data) setSessions(res.data);
      });
      fetchUserMeetingsAction().then((res) => {
        if (res.success && res.data) setMeetings(res.data);
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - hiddenSince > 120000) {
          fetchTeacherLiveSessionsAction().then((res) => {
            if (res.success && res.data) setSessions(res.data);
          });
          fetchUserMeetingsAction().then((res) => {
            if (res.success && res.data) setMeetings(res.data);
          });
        }
      }
    };

    const handleReplayUploaded = (e: any) => {
      const { sessionId, replayUrl } = e.detail || {};
      if (sessionId && replayUrl) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? { ...s, replayUrl: replayUrl, status: "ENDED" as const }
              : s
          )
        );
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("live:replay_uploaded", handleReplayUploaded);

    return () => {
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("live:replay_uploaded", handleReplayUploaded);
    };
  }, []);

  // Chargement des présences de la séance active
  useEffect(() => {
    if (!activeLiveSession) return;

    fetchLiveAttendanceAction(activeLiveSession.id).then((res) => {
      if (res.success && res.data) {
        setLiveStudentsList(res.data);
        const syncMap: Record<string, boolean> = {};
        res.data.forEach((item) => {
          syncMap[item.studentId] = item.present;
        });
        setAttendanceState((prev) => ({ ...prev, ...syncMap }));
      }
    });
  }, [activeLiveSession]);

  const teacherFullName = teacher.firstName && teacher.lastName
    ? `${teacher.firstName} ${teacher.lastName}`
    : teacher.email || "Professeur";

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

  // 1. Planifier une séance de cours
  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !title.trim()) return;

    const startObj = new Date(`${startDate}T${startTime}:00`);
    const endObj = new Date(`${startDate}T${endTime}:00`);

    if (startObj.getTime() < Date.now() - 5 * 60 * 1000) {
      alert("Impossible de programmer une séance dans le passé. Veuillez choisir une date et heure futures.");
      return;
    }

    if (endObj.getTime() <= startObj.getTime()) {
      alert("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }

    setCreating(true);
    const res = await createLiveSessionAction({
      subjectId: selectedSubjectId,
      title: title.trim(),
      startTime: `${startDate}T${startTime}:00`,
      endTime: `${startDate}T${endTime}:00`,
    });

    if (res.success && res.data) {
      const selectedSubject = assignedSubjects.find((s) => s.id === selectedSubjectId);
      const newSess: LiveSession = {
        ...res.data,
        subject: {
          id: selectedSubject?.id || "",
          name: selectedSubject?.name || "Matière",
          classGroupId: selectedSubject?.classGroupId || "",
          isMandatory: true,
          createdAt: selectedSubject?.createdAt || "",
          className: selectedSubject?.className,
        },
      };
      setSessions([newSess, ...sessions]);
      setCreateModalOpen(false);
      setTitle("Séance 1 : Découverte & Fondations");
    } else {
      alert(res.error || "Erreur lors de la planification.");
    }
    setCreating(false);
  };

  // Ouvrir la modale d'édition de séance
  const handleOpenEditSession = (sess: LiveSession) => {
    setEditSessionId(sess.id);
    setEditSubjectId(sess.subjectId || sess.subject?.id || "");
    setEditTitle(sess.title);
    const start = new Date(sess.startTime);
    const end = new Date(sess.endTime);
    setEditStartDate(sess.startTime.slice(0, 10));
    const pad = (n: number) => String(n).padStart(2, "0");
    setEditStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
    setEditEndTime(`${pad(end.getHours())}:${pad(end.getMinutes())}`);
    setEditModalOpen(true);
  };

  // Enregistrer la modification de séance
  const handleUpdateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSessionId || !editSubjectId || !editTitle.trim()) return;

    const startObj = new Date(`${editStartDate}T${editStartTime}:00`);
    const endObj = new Date(`${editStartDate}T${editEndTime}:00`);

    if (startObj.getTime() < Date.now() - 5 * 60 * 1000) {
      alert("Impossible de reprogrammer une séance dans le passé. Veuillez choisir une date et heure futures.");
      return;
    }

    if (endObj.getTime() <= startObj.getTime()) {
      alert("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }

    setEditing(true);
    const res = await updateLiveSessionAction({
      sessionId: editSessionId,
      subjectId: editSubjectId,
      title: editTitle.trim(),
      startTime: `${editStartDate}T${editStartTime}:00`,
      endTime: `${editStartDate}T${editEndTime}:00`,
    });

    if (res.success && res.data) {
      const selectedSubject = assignedSubjects.find((s) => s.id === editSubjectId);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === editSessionId
            ? {
                ...s,
                title: editTitle.trim(),
                subjectId: editSubjectId,
                startTime: `${editStartDate}T${editStartTime}:00`,
                endTime: `${editStartDate}T${editEndTime}:00`,
                subject: {
                  id: selectedSubject?.id || s.subject?.id || "",
                  name: selectedSubject?.name || s.subject?.name || "Matière",
                  classGroupId: selectedSubject?.classGroupId || s.subject?.classGroupId || "",
                  isMandatory: true,
                  createdAt: s.subject?.createdAt || "",
                  className: selectedSubject?.className || s.subject?.className,
                },
              }
            : s
        )
      );
      setEditModalOpen(false);
    } else {
      alert(res.error || "Erreur lors de la modification de la séance.");
    }
    setEditing(false);
  };

  // Supprimer une séance
  const handleDeleteSession = async (sessionId: string, title: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer définitivement la séance "${title}" ?`)) return;
    const res = await deleteLiveSessionAction(sessionId);
    if (res.success) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } else {
      alert(res.error || "Erreur lors de la suppression.");
    }
  };

  // 2. Démarrer le cours en direct
  const handleStartLive = async (session: LiveSession) => {
    setStartingSessionId(session.id);
    try {
      const res = await fetchLiveAttendanceAction(session.id);
      if (res.success && res.data) {
        setLiveStudentsList(res.data);
        const initialAtt: Record<string, boolean> = {};
        res.data.forEach((a) => {
          initialAtt[a.studentId] = a.present;
        });
        setAttendanceState(initialAtt);
      }

      await updateSessionStatusAction(session.id, "LIVE");
      if (teacher?.id) {
        markStudentAutoPresentAction(session.id).catch(() => {});
      }
      const updated = { ...session, status: "LIVE" as const };
      setActiveLiveSession(updated);
      setSessions((prev) => prev.map((s) => (s.id === session.id ? updated : s)));
    } catch (err) {
      console.error("Error starting live:", err);
    } finally {
      setStartingSessionId(null);
    }
  };

  // 3. Terminer le cours en direct
  const handleEndLive = async (sessionId: string) => {
    setEndingLive(true);
    setEndingStep("1/2 Finalisation & envoi du Replay vidéo...");

    try {
      let uploadedReplayUrl: string | null = null;
      if (jitsiRef.current && jitsiRef.current.isRecording()) {
        const stopPromise = jitsiRef.current.stopRecording();
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 30000));
        uploadedReplayUrl = await Promise.race([stopPromise, timeoutPromise]);
      }

      setEndingStep("2/2 Validation définitive de l'émargement...");
      const list = Object.entries(attendanceState).map(([studentId, present]) => ({
        studentId,
        present,
      }));
      if (list.length > 0) {
        await saveAttendanceAction({ sessionId, attendanceList: list }).catch(() => {});
      }

      await updateSessionStatusAction(sessionId, "ENDED").catch(() => {});

      setActiveLiveSession(null);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                status: "ENDED" as const,
                replayUrl: uploadedReplayUrl || s.replayUrl,
              }
            : s
        )
      );

      setEndLiveToast(
        uploadedReplayUrl
          ? "✓ Séance terminée avec succès ! Replay vidéo envoyé et disponible pour les élèves."
          : "✓ Séance terminée avec succès ! Feuille d'émargement enregistrée."
      );
      setTimeout(() => setEndLiveToast(null), 5000);
    } catch (err) {
      console.error("Error ending live session:", err);
      setActiveLiveSession(null);
    } finally {
      setEndingLive(false);
      setEndingStep("");
    }
  };

  // 4. Enregistrer l'appel
  const handleSaveAttendance = async (sessionId: string) => {
    setSavingAttendance(true);
    setAttendanceSavedSuccess(false);

    const list = Object.entries(attendanceState).map(([studentId, present]) => ({
      studentId,
      present,
    }));

    await saveAttendanceAction({ sessionId, attendanceList: list });
    setSavingAttendance(false);
    setAttendanceSavedSuccess(true);
    setTimeout(() => setAttendanceSavedSuccess(false), 3000);
  };

  // Basculer la présence d'un élève
  const toggleStudentPresence = (studentId: string) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  // 5. Publier ou mettre à jour le replay vidéo
  const handlePublishReplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replayModalSession) return;
    setUploadingReplay(true);

    if (replayVideoFile) {
      try {
        const formData = new FormData();
        formData.append("file", replayVideoFile);
        formData.append("sessionId", replayModalSession.id);

        const apiRes = await fetch("/api/replays/upload", {
          method: "POST",
          body: formData,
        });

        const apiData = await apiRes.json();

        if (apiRes.ok && apiData.success && apiData.replayUrl) {
          setSessions(
            sessions.map((s) =>
              s.id === replayModalSession.id
                ? { ...s, replayUrl: apiData.replayUrl, status: "ENDED" as const }
                : s
            )
          );
          setReplaySuccess(true);
          setTimeout(() => {
            setReplayModalSession(null);
            setReplaySuccess(false);
            setReplayVideoFile(null);
            setReplayUrlInput("");
          }, 1500);
          return;
        }

        const uploadRes = await uploadReplayFileAction(formData);
        if (uploadRes.success && uploadRes.replayUrl) {
          setSessions(
            sessions.map((s) =>
              s.id === replayModalSession.id
                ? { ...s, replayUrl: uploadRes.replayUrl, status: "ENDED" as const }
                : s
            )
          );
          setReplaySuccess(true);
          setTimeout(() => {
            setReplayModalSession(null);
            setReplaySuccess(false);
            setReplayVideoFile(null);
            setReplayUrlInput("");
          }, 1500);
        } else {
          alert(`Erreur: ${uploadRes.error || apiData.error || "Échec du téléversement"}`);
        }
      } catch (err: any) {
        alert(`Erreur: ${err.message || "Échec du téléversement"}`);
      }
    } else if (replayUrlInput.trim()) {
      const res = await attachReplayUrlAction({
        sessionId: replayModalSession.id,
        replayUrl: replayUrlInput,
      });
      if (res.success) {
        setSessions(
          sessions.map((s) =>
            s.id === replayModalSession.id ? { ...s, replayUrl: replayUrlInput } : s
          )
        );
        setReplaySuccess(true);
        setTimeout(() => {
          setReplayModalSession(null);
          setReplaySuccess(false);
          setReplayUrlInput("");
        }, 1500);
      }
    }
    setUploadingReplay(false);
  };

  // Filtrage des réunions de direction
  const filteredMeetings = meetings.filter((m) => {
    if (meetingFilter === "live") return m.status === "LIVE";
    if (meetingFilter === "scheduled") return m.status === "SCHEDULED";
    if (meetingFilter === "replays") return !!m.replayUrl;
    return true;
  });

  const liveCoursesCount = sessions.filter((s) => s.status === "LIVE").length;
  const liveMeetingsCount = meetings.filter((m) => m.status === "LIVE").length;
  const replaysCount = sessions.filter((s) => !!s.replayUrl).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Général */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Classe Virtuelle &amp; Visioconférences
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Planning &amp; Rencontres en Direct
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Gérez vos cours en direct avec vos élèves et participez aux visioconférences officielles de la direction.
          </p>
        </div>

        {planningTab === "courses" && !activeLiveSession && (
          <button
            onClick={() => setCreateModalOpen(true)}
            disabled={assignedSubjects.length === 0}
            className="bg-orange hover:bg-orange/90 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-orange/20 transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-5 h-5" />
            Planifier un cours
          </button>
        )}
      </div>

      {/* TABS DE NAVIGATION INTUITIFS */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={() => {
            handleSelectPlanningTab("courses");
            setProfViewMode("timetable");
          }}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "courses" && profViewMode === "timetable"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-turquoise/20"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Calendar className={`w-4 h-4 ${planningTab === "courses" && profViewMode === "timetable" ? "text-turquoise" : "text-navy/40"}`} />
          <span>Emploi</span>
        </button>

        <button
          type="button"
          onClick={() => {
            handleSelectPlanningTab("courses");
            if (profViewMode === "timetable") setProfViewMode("cards");
          }}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "courses" && profViewMode !== "timetable"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-orange/20"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <GraduationCap className={`w-4 h-4 ${planningTab === "courses" && profViewMode !== "timetable" ? "text-orange" : "text-navy/40"}`} />
          <span>Directs</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "courses" && profViewMode !== "timetable" ? "bg-orange/15 text-orange" : "bg-navy/10 text-navy/60"
            }`}
          >
            {sessions.length}
          </span>
          {liveCoursesCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-orange animate-ping" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelectPlanningTab("meetings")}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "meetings"
              ? "bg-gradient-to-r from-purple-900 to-indigo-900 text-white shadow-md shadow-purple-900/20"
              : "text-purple-900/70 hover:text-purple-950 hover:bg-purple-50"
          }`}
        >
          <Shield className={`w-4 h-4 ${planningTab === "meetings" ? "text-purple-300" : "text-purple-600"}`} />
          <span>Direction Directs</span>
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
      </div>

      {/* ========================================================= */}
      {/* ONGLET 1 : MES COURS EN DIRECT (CLASSES & ÉLÈVES)        */}
      {/* ========================================================= */}
      {planningTab === "courses" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Métriques des cours */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
              <span className="text-[10px] font-black uppercase tracking-wider text-orange block mb-1">
                Cours en Direct Actuellement
              </span>
              <div className="text-3xl font-black text-orange flex items-center gap-2">
                {liveCoursesCount}
                {liveCoursesCount > 0 && <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />}
              </div>
              <p className="text-xs text-navy/50 mt-1">Séances ouvertes en direct</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
              <span className="text-[10px] font-black uppercase tracking-wider text-turquoise block mb-1">
                Mes Cours Programmés
              </span>
              <div className="text-3xl font-black text-turquoise">{sessions.length}</div>
              <p className="text-xs text-navy/50 mt-1">Séances prévues avec vos classes</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
              <span className="text-[10px] font-black uppercase tracking-wider text-navy/50 block mb-1">
                Replays Vidéo Publiés
              </span>
              <div className="text-3xl font-black text-navy">{replaysCount}</div>
              <p className="text-xs text-navy/50 mt-1">Disponibles pour révision élèves</p>
            </div>
          </div>

          {/* MODE LIVE ACTIF (ÉCRAN DE CLASSE VIRTUELLE & ÉMARGEMENT) */}
          {activeLiveSession && (
            <div className="space-y-6">
              <div className="bg-orange/10 border-2 border-orange/30 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full bg-orange animate-ping" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                      Séance en Direct en Cours
                    </span>
                    <h3 className="text-lg font-black text-navy">
                      {activeLiveSession.title} — {activeLiveSession.subject?.name} ({activeLiveSession.subject?.className})
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveLiveSession(null)}
                    disabled={endingLive}
                    className="bg-white hover:bg-navy/5 text-navy font-bold text-xs px-4 py-2.5 rounded-xl border border-navy/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Masquer la vidéo
                  </button>
                  <button
                    onClick={() => handleEndLive(activeLiveSession.id)}
                    disabled={endingLive}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-red-600/20 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {endingLive ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{endingStep || "Clôture en cours..."}</span>
                      </>
                    ) : (
                      <>
                        <PhoneOff className="w-4 h-4" />
                        <span>Terminer la séance</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {endLiveToast && (
                <div className="p-4 bg-teal-50 border border-turquoise/30 rounded-2xl text-xs font-bold text-teal-dark flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-turquoise shrink-0" />
                  <span>{endLiveToast}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8">
                  <JitsiEmbed
                    ref={jitsiRef}
                    roomName={activeLiveSession.roomName}
                    displayName={teacherFullName}
                    sessionId={activeLiveSession.id}
                    title={`${activeLiveSession.subject?.name} • ${activeLiveSession.title}`}
                    isTeacher={true}
                    showLeaveButton={false}
                    onLeave={() => handleEndLive(activeLiveSession.id)}
                  />
                </div>

                <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-navy/5">
                    <div>
                      <h3 className="font-bold text-navy text-sm flex items-center gap-2">
                        <Users className="w-4 h-4 text-turquoise" />
                        Feuille d&apos;Émargement
                      </h3>
                      <p className="text-[11px] text-navy/50">Appel des élèves de la classe</p>
                    </div>
                    <span className="text-xs font-black text-teal-dark bg-teal-50 px-2.5 py-1 rounded-full">
                      {Object.values(attendanceState).filter(Boolean).length} / {liveStudentsList.length} présents
                    </span>
                  </div>

                  {liveStudentsList.length === 0 ? (
                    <div className="text-center py-6 text-xs text-navy/40">
                      Aucun élève inscrit dans ce groupe pour le moment.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {liveStudentsList.map((att) => {
                        const isPresent = !!attendanceState[att.studentId];
                        const studentName = att.student?.firstName && att.student?.lastName
                          ? `${att.student.firstName} ${att.student.lastName}`
                          : att.student?.email || "Élève";

                        return (
                          <div
                            key={att.studentId}
                            onClick={() => toggleStudentPresence(att.studentId)}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                              isPresent
                                ? "bg-teal-50/70 border-turquoise/40 text-teal-900"
                                : "bg-blue-vlight/30 border-navy/5 text-navy/60 hover:border-navy/20"
                            }`}
                          >
                            <span className="text-xs font-bold">{studentName}</span>
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                                isPresent ? "bg-turquoise text-white" : "bg-navy/10 text-navy/40"
                              }`}
                            >
                              {isPresent ? <Check className="w-3.5 h-3.5" /> : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <button
                    onClick={() => handleSaveAttendance(activeLiveSession.id)}
                    disabled={savingAttendance}
                    className="w-full bg-navy hover:bg-navy/90 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {savingAttendance ? (
                      "Enregistrement..."
                    ) : attendanceSavedSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-turquoise" /> Présences Enregistrées !
                      </>
                    ) : (
                      "Enregistrer l'appel"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LISTE DES SÉANCES PLANIFIÉES ET EMPLOI DU TEMPS */}
          {!activeLiveSession && (
            <div className="space-y-6">
              {/* Sélecteur de vue : Emploi du temps Semaine (Figma) vs Liste des séances */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-navy/10 shadow-xs">
                {profViewMode !== "timetable" ? (
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setProfViewMode("cards")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      profViewMode === "cards"
                        ? "bg-navy text-white shadow-xs"
                        : "text-navy/60 hover:text-navy"
                    }`}
                  >
                    📋 Directs ({sessions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfViewMode("history")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      profViewMode === "history"
                        ? "bg-turquoise text-white shadow-xs"
                        : "text-navy/60 hover:text-navy"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 inline mr-1" />
                    Historique ({pastProfSessions.length})
                  </button>
                </div>
                ) : (
                  <div className="text-xs font-extrabold text-navy/60 px-2 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-turquoise" />
                    Emploi du temps hebdomadaire
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Programmer un cours</span>
                </button>
              </div>

              {/* VUE 3 : HISTORIQUE D'ENSEIGNEMENT */}
              {profViewMode === "history" && (
                <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-black text-navy">Historique d&apos;enseignement</h2>
                      <p className="text-xs text-navy/60">
                        Séances déjà passées ou dispensées, durée réelle, présence et replays.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={histClass}
                        onChange={(e) => {
                          setHistClass(e.target.value);
                          setHistSubject("ALL");
                        }}
                        className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
                      >
                        <option value="ALL">Toutes mes classes</option>
                        {histClasses.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        value={histSubject}
                        onChange={(e) => setHistSubject(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
                      >
                        <option value="ALL">Toutes mes matières</option>
                        {histSubjectsForClass.map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                      <select
                        value={histPeriod}
                        onChange={(e) => setHistPeriod(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
                      >
                        <option value="ALL">Toute période</option>
                        <option value="7D">7 derniers jours</option>
                        <option value="30D">30 derniers jours</option>
                        <option value="90D">3 derniers mois</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setHistApplied({ className: histClass, subject: histSubject, period: histPeriod })
                        }
                        className="px-4 py-2 rounded-xl bg-navy hover:bg-navy/90 text-white text-xs font-black cursor-pointer"
                      >
                        Appliquer
                      </button>
                    </div>
                  </div>

                  {filteredHistSessions.length === 0 ? (
                    <p className="text-xs text-navy/50 text-center py-10 bg-slate-50 border border-dashed border-navy/15 rounded-2xl">
                      Aucune séance terminée pour ces filtres.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-navy/10 rounded-2xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                            <th className="py-3 px-4">Séance / Matière</th>
                            <th className="py-3 px-4">Classe</th>
                            <th className="py-3 px-4">Date &amp; Durée</th>
                            <th className="py-3 px-4 text-center">Élèves présents</th>
                            <th className="py-3 px-4">Ma présence</th>
                            <th className="py-3 px-4 text-right">Replay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/5 text-xs">
                          {filteredHistSessions.map((sess) => {
                            const durH =
                              sess.startTime && sess.endTime
                                ? Math.max(
                                    0.5,
                                    Math.round(
                                      ((new Date(sess.endTime).getTime() - new Date(sess.startTime).getTime()) /
                                        3600000) *
                                        100
                                    ) / 100
                                  )
                                : 1;
                            const presentCount = (sess.attendance || []).filter(
                              (a: any) => a.present || a.status === "PRESENT" || a.status === "RETARD"
                            ).length;
                            const tp = (sess as any).teacherPresence || "PRESENT";
                            return (
                              <tr key={sess.id} className="hover:bg-slate-50/70">
                                <td className="py-3 px-4">
                                  <div className="font-bold text-navy">{sess.title}</div>
                                  <div className="text-[11px] text-navy/50">{sess.subject?.name || "—"}</div>
                                </td>
                                <td className="py-3 px-4 text-navy/70">{sess.className || sess.subject?.className || "—"}</td>
                                <td className="py-3 px-4 text-navy/70">
                                  {sess.startTime
                                    ? new Date(sess.startTime).toLocaleDateString("fr-FR", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : "—"}{" "}
                                  • <strong>{durH} h</strong>
                                </td>
                                <td className="py-3 px-4 text-center font-bold text-navy">{presentCount}</td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                      tp === "PRESENT"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : tp === "RETARD"
                                        ? "bg-amber-50 text-amber-700 border-amber-200"
                                        : "bg-red-50 text-red-700 border-red-200"
                                    }`}
                                  >
                                    {tp}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  {sess.replayUrl ? (
                                    <a
                                      href={sess.replayUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-turquoise/10 text-teal-dark text-[11px] font-black hover:bg-turquoise/20"
                                    >
                                      <Play className="w-3 h-3 fill-current" /> Replay
                                    </a>
                                  ) : (
                                    <span className="text-navy/30 text-[11px]">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* VUE 1 : GRILLE EMPLOI DU TEMPS HEBDOMADAIRE (FIGMA MAQUETTE) */}
              {profViewMode === "timetable" && (
                <WeeklyTimetable
                  title="Mon emploi du temps d'Enseignant"
                  subtitle={`Planning hebdomadaire des cours de ${teacherFullName} • Année 2026-2027`}
                  sessions={sessions}
                  role="PROF"
                  isEditable={false}
                  onJoinSession={(sess) => handleStartLive(sess)}
                  availableClasses={MOCK_CLASSES_LIST}
                  availableSubjects={assignedSubjects.length > 0 ? assignedSubjects : MOCK_ALL_SUBJECTS_LIST}
                />
              )}

              {/* VUE 2 : CARTES DÉTAILLÉES DES SÉANCES */}
              {profViewMode === "cards" && (
                <>
                  {sessions.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-4">
                      <div className="w-16 h-16 rounded-3xl bg-turquoise/10 text-turquoise flex items-center justify-center mx-auto">
                        <Video className="w-8 h-8" />
                      </div>
                      <h3 className="text-xl font-bold text-navy">Aucun cours planifié</h3>
                      <p className="text-sm text-navy/60 max-w-md mx-auto">
                        Planifiez votre premier cours en direct pour vos élèves en sélectionnant l&apos;une de vos matières.
                      </p>
                      <button
                        onClick={() => setCreateModalOpen(true)}
                        className="bg-orange text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md cursor-pointer"
                      >
                        Planifier un direct
                      </button>
                    </div>
                  ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sessions.map((sess) => {
                    const startDateObj = new Date(sess.startTime);
                    const endDateObj = new Date(sess.endTime);
                    const isScheduled = sess.status === "SCHEDULED";
                    const isEnded = sess.status === "ENDED";

                    return (
                      <div
                        key={sess.id}
                        className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-[10px] font-black uppercase tracking-wider text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                              {sess.subject?.name} • {sess.subject?.className}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                  isScheduled
                                    ? "bg-blue-100 text-sky-800"
                                    : isEnded
                                    ? "bg-navy/5 text-navy/50"
                                    : "bg-orange/15 text-orange"
                                }`}
                              >
                                {isScheduled ? "Programmé" : isEnded ? "Terminé" : "En direct"}
                              </span>

                              {isScheduled && (
                                <button
                                  onClick={() => handleOpenEditSession(sess)}
                                  className="p-1 rounded-lg text-navy/40 hover:text-turquoise hover:bg-turquoise/10 transition-colors cursor-pointer"
                                  title="Modifier la séance"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                onClick={() => handleDeleteSession(sess.id, sess.title)}
                                className="p-1 rounded-lg text-navy/40 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Supprimer la séance"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <h4 className="font-bold text-navy text-base mb-2">{sess.title}</h4>

                          <div className="space-y-1.5 text-xs text-navy/60">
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

                        <div className="mt-6 pt-4 border-t border-navy/5 flex items-center gap-2">
                          {isScheduled && (() => {
                            const roomObj = (sess as any).room;
                            const rn = sess.roomName || "";
                            const isVirtualSession =
                              Boolean(roomObj?.isVirtual) ||
                              (!roomObj &&
                                (!rn ||
                                  rn.startsWith("ecole-ai-") ||
                                  rn.startsWith("cours-") ||
                                  rn.startsWith("session-")));
                            if (!isVirtualSession) {
                              return (
                                <div className="w-full space-y-2">
                                  <div className="w-full bg-slate-100 text-navy/80 border border-navy/10 font-bold text-[11px] py-2 px-3 rounded-xl text-center">
                                    📍 Présentiel — {roomObj?.name || rn}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenPresentielRollCall(sess)}
                                    className="w-full bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                    Faire l&apos;appel &amp; Valider
                                  </button>
                                </div>
                              );
                            }
                            return (
                              <button
                                disabled={startingSessionId === sess.id}
                                onClick={() => handleStartLive(sess)}
                                className="w-full bg-orange hover:bg-orange/90 disabled:opacity-75 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                              >
                                {startingSessionId === sess.id ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                                    <span>Lancement de la classe...</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-4 h-4 fill-white" />
                                    <span>Démarrer le direct</span>
                                  </>
                                )}
                              </button>
                            );
                          })()}

                          {sess.status === "LIVE" && (
                            <button
                              onClick={() => setActiveLiveSession(sess)}
                              className="w-full bg-orange hover:bg-orange/90 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                            >
                              <Play className="w-4 h-4 fill-white" />
                              Rejoindre le direct en cours
                            </button>
                          )}

                          {sess.replayUrl ? (
                            <div className="w-full space-y-2">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setSelectedPreviewReplaySession(sess)}
                                  className="flex-1 bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5 fill-white" />
                                  Visionner Replay
                                </button>
                                <button
                                  onClick={() => {
                                    setReplayModalSession(sess);
                                    setReplayUrlInput(sess.replayUrl || "");
                                  }}
                                  className="px-3 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-dark font-bold text-xs rounded-xl border border-turquoise/30 transition-all flex items-center justify-center gap-1 cursor-pointer"
                                  title="Modifier le lien du replay"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  Modifier
                                </button>
                              </div>
                              <div className="text-[10px] font-bold text-teal-dark bg-teal-50 border border-turquoise/20 py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-turquoise" />
                                <span>Replay actif et disponible pour les élèves</span>
                              </div>
                            </div>
                          ) : isEnded ? (
                            <div className="w-full space-y-2">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleStartLive(sess)}
                                  className="flex-1 bg-blue-vlight hover:bg-turquoise/15 text-navy hover:text-teal-dark font-bold text-xs py-2 rounded-xl border border-navy/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                  Relancer
                                </button>
                                <button
                                  onClick={() => {
                                    setReplayModalSession(sess);
                                    setReplayUrlInput(sess.replayUrl || "");
                                  }}
                                  className="flex-1 bg-orange/10 hover:bg-orange/20 text-orange font-bold text-xs py-2 rounded-xl border border-orange/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  Publier Replay
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
        </div>
      )}

      {/* ========================================================= */}
      {/* ONGLET 2 : VISIOCONFÉRENCES & RÉUNIONS DIRECTION         */}
      {/* ========================================================= */}
      {planningTab === "meetings" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* SALON EN DIRECT DE RÉUNION INSTITUTIONNELLE */}
          {activeMeetingSession && (
            <div className="space-y-4 animate-in zoom-in-95">
              <div className="bg-[#2d1b4e] text-white rounded-3xl p-5 flex items-center justify-between shadow-xl border border-purple-500/20">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full bg-purple-400 animate-ping" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full">
                      🔴 Visioconférence Institutionnelle (Enseignant)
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
                displayName={`Prof. ${teacher.firstName || ""} ${teacher.lastName || ""}`.trim()}
                title={activeMeetingSession.title}
                isTeacher={true}
                onLeave={() => setActiveMeetingSession(null)}
              />
            </div>
          )}

          {!activeMeetingSession && (
            <>
              {/* Bannière de présentation des réunions */}
              <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 rounded-3xl p-6 text-white shadow-lg border border-purple-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center font-black shrink-0 shadow-inner">
                    <Shield className="w-6 h-6 text-purple-300" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-black uppercase tracking-wider mb-1">
                      Instances &amp; Concertations
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-white">
                      Visioconférences &amp; Réunions de Direction
                    </h2>
                    <p className="text-xs text-white/70 max-w-xl">
                      Participez aux conseils pédagogiques, réunions d&apos;équipe et assemblées générales programmées par la Direction.
                    </p>
                  </div>
                </div>

                {/* Filtres rapides */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setMeetingFilter("all")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      meetingFilter === "all"
                        ? "bg-white text-purple-950 font-black shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    Toutes ({meetings.length})
                  </button>
                  <button
                    onClick={() => setMeetingFilter("live")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      meetingFilter === "live"
                        ? "bg-orange text-white font-black shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    En direct ({meetings.filter((m) => m.status === "LIVE").length})
                  </button>
                  <button
                    onClick={() => setMeetingFilter("scheduled")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      meetingFilter === "scheduled"
                        ? "bg-white text-purple-950 font-black shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    Programmées ({meetings.filter((m) => m.status === "SCHEDULED").length})
                  </button>
                  <button
                    onClick={() => setMeetingFilter("replays")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      meetingFilter === "replays"
                        ? "bg-turquoise text-white font-black shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    Replays ({meetings.filter((m) => !!m.replayUrl).length})
                  </button>
                </div>
              </div>

              {/* Liste des réunions de direction */}
              {filteredMeetings.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
                  <div className="w-16 h-16 rounded-3xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto">
                    <Video className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-navy">Aucune visioconférence de direction</h3>
                  <p className="text-xs text-navy/60 max-w-md mx-auto">
                    {meetingFilter === "all"
                      ? "Aucune réunion institutionnelle n'est actuellement programmée pour vous par la direction."
                      : "Aucune visioconférence ne correspond à ce filtre pour le moment."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMeetings.map((m) => {
                    const startDate = new Date(m.startTime);
                    const isLive = m.status === "LIVE";
                    const isEnded = m.status === "ENDED";

                    const audienceLabel =
                      m.targetAudience === "all_teachers"
                        ? "🧑‍🏫 Tous les Enseignants"
                        : m.targetAudience === "class_teachers"
                        ? `🎓 Équipe Pédagogique — ${m.class?.name || "Classe"}`
                        : m.targetAudience === "all_parents"
                        ? "👨‍👩‍👧 Assemblée Parents & Direction"
                        : m.targetAudience === "class_parents"
                        ? `🏫 Réunion Parents — ${m.class?.name || "Classe"}`
                        : "🛡️ Direction";

                    return (
                      <div
                        key={m.id}
                        className={`bg-white rounded-3xl p-6 border transition-all flex flex-col justify-between hover:shadow-md ${
                          isLive
                            ? "border-purple-500 ring-2 ring-purple-500/20 shadow-md"
                            : "border-purple-100/80 shadow-xs"
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                              {audienceLabel}
                            </span>

                            {isLive ? (
                              <span className="text-[10px] font-black text-white bg-orange px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> EN DIRECT
                              </span>
                            ) : isEnded ? (
                              <span className="text-[10px] font-bold text-navy/40 bg-navy/5 px-2.5 py-0.5 rounded-full">
                                Terminée
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                                Programmée
                              </span>
                            )}
                          </div>

                          <h4 className="font-bold text-navy text-base leading-snug">{m.title}</h4>
                          {m.description && (
                            <p className="text-xs text-navy/60 line-clamp-2 leading-relaxed">
                              {m.description}
                            </p>
                          )}

                          <div className="space-y-1.5 text-xs text-navy/60 pt-1">
                            <div className="flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              <span suppressHydrationWarning>
                                {startDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} à{" "}
                                {startDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-navy/40 shrink-0" />
                              <span>
                                Organisé par : <strong className="text-navy">{getMeetingOrganizerLabel(m)}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-navy/5">
                          {isLive ? (
                            <button
                              type="button"
                              onClick={() => setActiveMeetingSession(m)}
                              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-purple-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                            >
                              <Video className="w-4 h-4" />
                              <span>🔴 Rejoindre la Réunion en Direct 🎥</span>
                            </button>
                          ) : m.replayUrl ? (
                            <button
                              type="button"
                              onClick={() => setSelectedMeetingReplay(m)}
                              className="w-full py-2.5 rounded-xl bg-turquoise hover:bg-turquoise/90 text-white text-xs font-black shadow-md shadow-turquoise/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Play className="w-4 h-4 fill-white" />
                              <span>Visionner le Replay Vidéo 🍿</span>
                            </button>
                          ) : isEnded ? (
                            <div className="text-center text-[11px] text-navy/40 py-2.5 bg-navy/5 rounded-xl">
                              Réunion terminée • Replay non disponible
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveMeetingSession(m)}
                              className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5 text-purple-600" />
                              <span>Accéder au salon de réunion</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODALES : REPLAY & ÉDITION & CRÉATION                    */}
      {/* ========================================================= */}

      {/* MODALE : Publier un Replay Vidéo (Cours) */}
      {replayModalSession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  Médiathèque Vidéo
                </span>
                <h3 className="text-xl font-black text-navy">Publier le Replay du Cours</h3>
                <p className="text-xs text-navy/60">
                  {replayModalSession.subject?.name} • {replayModalSession.title}
                </p>
              </div>
              <button
                onClick={() => setReplayModalSession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {replaySuccess ? (
              <div className="p-6 bg-teal-50 border border-turquoise/30 rounded-2xl text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-turquoise mx-auto" />
                <h4 className="font-bold text-navy text-sm">Replay Publié avec Succès !</h4>
                <p className="text-xs text-navy/60">
                  Les élèves de la classe peuvent maintenant revoir ce cours dans leur espace.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePublishReplay} className="space-y-4">
                <div className="bg-blue-vlight/60 p-4 rounded-2xl border border-navy/10 space-y-2">
                  <label className="block text-xs font-bold text-navy uppercase">
                    1. Déposer le fichier vidéo enregistré (.webm / .mp4)
                  </label>
                  <input
                    type="file"
                    accept="video/webm,video/mp4,video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setReplayVideoFile(e.target.files[0]);
                      }
                    }}
                    className="w-full text-xs text-navy file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange file:text-white hover:file:bg-orange/90 cursor-pointer"
                  />
                  <p className="text-[10px] text-navy/40">
                    Déposez ici la vidéo téléchargée lors du direct.
                  </p>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 leading-relaxed space-y-1">
                  <div className="font-extrabold">⚠️ Limitation hébergement gratuit (Render Free / Vercel)</div>
                  <p>
                    En production, MinIO (<code>MINIO_ENDPOINT=localhost</code>) n&apos;est pas présent sur Render : les fichiers uploadés sont stockés dans le dossier temporaire <code>/tmp/ecole_ai_minio_fallback</code>, <strong>effacé à chaque mise en veille ou redémarrage de Render Free</strong> (et limités à 4,5 Mo via Vercel).
                  </p>
                  <p>
                    Pour un replay <strong>permanent</strong> lisible par le prof et les élèves, privilégiez le champ <strong>2. URL directe</strong> avec un lien <strong>YouTube (Non répertorié)</strong> ou <strong>Google Drive</strong>.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    2. Ou coller une URL directe (YouTube, Google Drive, MP4)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={replayUrlInput}
                    onChange={(e) => setReplayUrlInput(e.target.value)}
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                  <button
                    type="button"
                    onClick={() => setReplayModalSession(null)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingReplay || (!replayVideoFile && !replayUrlInput.trim())}
                    className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {uploadingReplay ? "Téléversement..." : "Publier pour les élèves ➔"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODALE : Lecteur Replay Vidéo pour le professeur (Cours) */}
      {selectedPreviewReplaySession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-4xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Replay Vidéo • Aperçu Enseignant
                </span>
                <h3 className="text-xl font-black text-navy">{selectedPreviewReplaySession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedPreviewReplaySession.subject?.name} • {selectedPreviewReplaySession.subject?.className}
                </p>
              </div>
              <button
                onClick={() => setSelectedPreviewReplaySession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center shadow-lg">
              {selectedPreviewReplaySession.replayUrl ? (
                <ReplayPlayer
                  src={selectedPreviewReplaySession.replayUrl}
                  title={`${selectedPreviewReplaySession.subject?.name} • ${selectedPreviewReplaySession.title}`}
                />
              ) : (
                <div className="text-white/60 text-sm">Replay non disponible.</div>
              )}
            </div>

            {selectedPreviewReplaySession.replayUrl?.includes("/api/storage/file/") && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 leading-relaxed">
                <strong>Note technique :</strong> si la vidéo reste noire, le fichier temporaire enregistré dans{" "}
                <code>/tmp/ecole_ai_minio_fallback</code> a été effacé lors d&apos;une mise en veille/redémarrage de{" "}
                <strong>Render Free</strong>. Utilisez <strong>Modifier</strong> pour coller un lien permanent{" "}
                <strong>YouTube (Non répertorié)</strong> ou <strong>Google Drive</strong>.
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-navy/5">
              <button
                onClick={() => setSelectedPreviewReplaySession(null)}
                className="bg-navy text-white font-bold text-xs px-6 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE : Lecteur Replay Réunion pour le professeur */}
      {selectedMeetingReplay && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-4xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                  Replay Visioconférence &amp; Réunion • Espace Enseignant
                </span>
                <h3 className="text-xl font-black text-navy">{selectedMeetingReplay.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedMeetingReplay.description || "Enregistrement de la réunion officielle de l'établissement."}
                </p>
              </div>
              <button
                onClick={() => setSelectedMeetingReplay(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center shadow-lg">
              {selectedMeetingReplay.replayUrl ? (
                <ReplayPlayer
                  src={selectedMeetingReplay.replayUrl}
                  title={`Réunion • ${selectedMeetingReplay.title}`}
                />
              ) : (
                <div className="text-white/60 text-sm">Replay non disponible.</div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-navy/5">
              <button
                onClick={() => setSelectedMeetingReplay(null)}
                className="bg-navy text-white font-bold text-xs px-6 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE : Planifier un cours */}
      {createModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange/10 text-orange flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-navy">Planifier un Cours</h3>
                  <p className="text-xs text-navy/60">Création de salle Jitsi sécurisée</p>
                </div>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Matière &amp; Classe
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
                >
                  {assignedSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Titre du cours / Séance
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Séance 1 : Découverte des fractions"
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Date du cours
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Heure de Début
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Heure de Fin
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {creating ? "Création..." : "Programmer la séance ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : Modifier un cours en direct */}
      {editModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-turquoise/10 text-turquoise flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-navy">Modifier la Séance</h3>
                  <p className="text-xs text-navy/60">Mise à jour et notification des élèves</p>
                </div>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSession} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Matière &amp; Classe
                </label>
                <select
                  value={editSubjectId}
                  onChange={(e) => setEditSubjectId(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
                >
                  {assignedSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Titre du cours / Séance
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Ex: Séance 1 : Découverte des fractions"
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Date du cours
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Heure de Début
                  </label>
                  <input
                    type="time"
                    required
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Heure de Fin
                  </label>
                  <input
                    type="time"
                    required
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-sm font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md shadow-turquoise/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {editing ? "Enregistrement..." : "Enregistrer les modifications ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Feuille d'appel — Séance en présentiel */}
      {presentielModalSession && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-navy/10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-navy/5 flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise mb-1">
                  Feuille d&apos;appel — Présentiel
                </div>
                <h3 className="text-lg font-extrabold text-navy">
                  {presentielModalSession.title}
                </h3>
                <p className="text-xs text-navy/55 font-medium mt-0.5">
                  {presentielModalSession.subject?.name || "Matière"} •{" "}
                  {(presentielModalSession as any).classGroup?.name ||
                    presentielModalSession.className ||
                    "Classe"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPresentielModalSession(null)}
                className="p-2 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="bg-teal-50/70 border border-turquoise/25 rounded-2xl px-4 py-3 text-xs text-teal-dark font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-turquoise shrink-0" />
                <span>
                  En validant l&apos;appel, votre présence enseignant est automatiquement enregistrée
                  comme <strong>Présent</strong>.
                </span>
              </div>

              {loadingPresentielRoster ? (
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-navy/50 font-medium">
                  <Loader2 className="w-4 h-4 animate-spin text-turquoise" />
                  Chargement des élèves inscrits...
                </div>
              ) : presentielRoster.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 border border-dashed border-navy/15 rounded-2xl px-4">
                  <p className="text-sm font-bold text-navy/70">
                    Aucun élève inscrit dans ce groupe pour le moment.
                  </p>
                  <p className="text-xs text-navy/45 mt-1">
                    Vous pouvez tout de même valider pour enregistrer votre présence.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {presentielRoster.map((student) => (
                    <div
                      key={student.studentId}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl border border-navy/10 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-navy truncate">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-[11px] text-navy/45 font-medium">
                          {student.alreadyMarked ? "Déjà pointé" : "En attente d'appel"}
                          {student.pseudo ? ` • @${student.pseudo}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(
                          [
                            { code: "PRESENT", label: "P", title: "Présent", active: "bg-emerald-600 text-white border-emerald-600" },
                            { code: "RETARD", label: "R", title: "Retard", active: "bg-amber-500 text-white border-amber-500" },
                            { code: "ABSENT", label: "A", title: "Absent", active: "bg-rose-600 text-white border-rose-600" },
                            { code: "EXCUSE", label: "E", title: "Excusé", active: "bg-slate-600 text-white border-slate-600" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.code}
                            type="button"
                            title={opt.title}
                            onClick={() => handleSetPresentielStatus(student.studentId, opt.code)}
                            className={`w-8 h-8 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                              student.status === opt.code
                                ? opt.active
                                : "bg-slate-50 text-navy/60 border-navy/10 hover:bg-slate-100"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {presentielModalSession.status !== "ENDED" && (
                <label className="flex items-center gap-2.5 text-xs font-bold text-navy/80 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={presentielMarkEnded}
                    onChange={(e) => setPresentielMarkEnded(e.target.checked)}
                    className="w-4 h-4 accent-turquoise rounded"
                  />
                  Marquer cette séance comme Terminée après validation
                </label>
              )}

              {presentielError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">
                  {presentielError}
                </div>
              )}
              {presentielSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">
                  {presentielSuccess}
                </div>
              )}
            </div>

            <div className="p-5 bg-slate-50/70 border-t border-navy/5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPresentielModalSession(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={loadingPresentielRoster || savingPresentiel}
                onClick={handleSavePresentielRollCall}
                className="bg-turquoise hover:bg-turquoise/90 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-turquoise/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                {savingPresentiel ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Validation...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Valider l&apos;appel
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
