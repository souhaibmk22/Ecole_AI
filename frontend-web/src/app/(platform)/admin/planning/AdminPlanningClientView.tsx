"use client";

import { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  Video,
  Clock,
  User,
  Users,
  GraduationCap,
  Sparkles,
  Play,
  PhoneOff,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Shield,
  X,
  Plus,
  Trash2,
  Clock3,
  Edit3,
  Globe,
  Lock,
  EyeOff,
} from "lucide-react";
import { LiveSession, ClassItem, Profile, SubjectItem, AdminMeeting, MeetingTargetAudience } from "@/lib/types";
import JitsiEmbed from "@/components/platform/JitsiEmbed";
import ReplayPlayer from "@/components/platform/ReplayPlayer";
import WeeklyTimetable from "@/components/platform/WeeklyTimetable";
import {
  createLiveSessionByAdminAction,
  updateLiveSessionByAdminAction,
  deleteLiveSessionAction,
  deleteReplayUrlAction,
  fetchAdminAllLiveSessionsAction,
  createAdminMeetingAction,
  updateAdminMeetingAction,
  fetchAdminMeetingsAction,
  updateAdminMeetingStatusAction,
  deleteAdminMeetingAction,
  updateMeetingReplayUrlAction,
  toggleLiveSessionReplayVisibilityAction,
  toggleMeetingReplayVisibilityAction,
  fetchTeacherAvailabilitiesAction,
} from "./actions";
import { attachReplayUrlAction } from "@/app/(platform)/prof/planning/actions";

const AVAIL_DAYS = [
  { value: 0, label: "Dimanche" },
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
];

function getNextDateForDayOfWeek(dayOfWeek: number): string {
  const now = new Date();
  const currentDay = now.getDay();
  const diff = (dayOfWeek - currentDay + 7) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + diff);
  return target.toISOString().slice(0, 10);
}

function parseHHMMToMinutes(time?: string): number {
  if (!time) return 0;
  const [h, m] = time.split(":").map((n) => parseInt(n, 10));
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function isAvailabilityBooked(slot: any, sessions: LiveSession[]): boolean {
  const slotDay = Number(slot.dayOfWeek);
  const slotStart = parseHHMMToMinutes(slot.startTime);
  const slotEnd = parseHHMMToMinutes(slot.endTime);

  return sessions.some((s) => {
    if (!s || s.status === "CANCELLED") return false;
    if (s.teacherId !== slot.teacherId) return false;
    const startDate = new Date(s.startTime);
    const endDate = new Date(s.endTime);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return false;
    if (startDate.getDay() !== slotDay) return false;

    const sessStart = startDate.getHours() * 60 + startDate.getMinutes();
    const sessEnd = endDate.getHours() * 60 + endDate.getMinutes();
    return sessStart < slotEnd && sessEnd > slotStart;
  });
}

interface AdminPlanningClientViewProps {
  admin: Profile;
  initialSessions: LiveSession[];
  initialMeetings?: AdminMeeting[];
  initialAvailabilities?: any[];
  classes: ClassItem[];
  allSubjects: SubjectItem[];
  allTeachers: Profile[];
}

export default function AdminPlanningClientView({
  admin,
  initialSessions,
  initialMeetings = [],
  initialAvailabilities = [],
  classes,
  allSubjects,
  allTeachers,
}: AdminPlanningClientViewProps) {
  const [planningTab, setPlanningTab] = useState<"classes" | "meetings" | "availabilities">("classes");
  const [availabilities, setAvailabilities] = useState<any[]>(initialAvailabilities);
  const [loadingAvailabilities, setLoadingAvailabilities] = useState(false);
  const [availTeacherFilter, setAvailTeacherFilter] = useState<string>("all");

  const handleSelectPlanningTab = (tab: "classes" | "meetings" | "availabilities") => {
    setPlanningTab(tab);
    if (tab === "availabilities") {
      refreshAvailabilities();
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("admin_planning_tab", tab);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tab);
        window.history.replaceState({}, "", url.toString());
      } catch (e) {}
    }
  };

  const refreshAvailabilities = async () => {
    setLoadingAvailabilities(true);
    const res = await fetchTeacherAvailabilitiesAction();
    if (res.success && Array.isArray(res.data)) {
      setAvailabilities(res.data);
    }
    setLoadingAvailabilities(false);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get("tab");
      if (urlTab === "meetings" || urlTab === "classes" || urlTab === "availabilities") {
        setPlanningTab(urlTab);
      } else {
        const savedTab = localStorage.getItem("admin_planning_tab");
        if (savedTab === "meetings" || savedTab === "classes" || savedTab === "availabilities") {
          setPlanningTab(savedTab as "classes" | "meetings" | "availabilities");
        }
      }
    }
  }, []);
  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);
  const freeAvailabilities = availabilities.filter((a) => !isAvailabilityBooked(a, sessions));
  const [meetings, setMeetings] = useState<AdminMeeting[]>(initialMeetings);
  const [activeSupervisionSession, setActiveSupervisionSession] = useState<LiveSession | null>(null);
  const [activeMeetingSession, setActiveMeetingSession] = useState<AdminMeeting | null>(null);
  const [selectedReplaySession, setSelectedReplaySession] = useState<LiveSession | null>(null);
  const [selectedAttendanceSession, setSelectedAttendanceSession] = useState<LiveSession | null>(null);
  const [adminReplayModalSession, setAdminReplayModalSession] = useState<LiveSession | null>(null);
  const [adminReplayUrlInput, setAdminReplayUrlInput] = useState("");
  const [adminSavingReplay, setAdminSavingReplay] = useState(false);

  // Replay réunions
  const [selectedMeetingReplay, setSelectedMeetingReplay] = useState<AdminMeeting | null>(null);
  const [editMeetingReplayModal, setEditMeetingReplayModal] = useState<AdminMeeting | null>(null);
  const [editMeetingReplayUrl, setEditMeetingReplayUrl] = useState("");
  const [editMeetingReplayIsPublic, setEditMeetingReplayIsPublic] = useState(true);
  const [savingMeetingReplay, setSavingMeetingReplay] = useState(false);

  // Visibilité des replays & état de basculement
  const [adminReplayIsPublic, setAdminReplayIsPublic] = useState(true);
  const [togglingReplayId, setTogglingReplayId] = useState<string | null>(null);
  const [adminViewMode, setAdminViewMode] = useState<"timetable" | "cards">("timetable");

  // Modale création de réunion institutionnelle
  const [createMeetingModalOpen, setCreateMeetingModalOpen] = useState(false);
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState("Assemblée Générale & Échanges Parents");
  const [meetingDesc, setMeetingDesc] = useState("");
  const [meetingAudience, setMeetingAudience] = useState<MeetingTargetAudience>("all_parents");
  const [meetingClassId, setMeetingClassId] = useState<string>(classes[0]?.id || "");
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().slice(0, 10));
  const [meetingStartTime, setMeetingStartTime] = useState("18:00");
  const [meetingEndTime, setMeetingEndTime] = useState("19:30");

  // Modale édition de réunion institutionnelle
  const [editingMeeting, setEditingMeeting] = useState<AdminMeeting | null>(null);
  const [savingEditMeeting, setSavingEditMeeting] = useState(false);
  const [editMeetingTitle, setEditMeetingTitle] = useState("");
  const [editMeetingDesc, setEditMeetingDesc] = useState("");
  const [editMeetingAudience, setEditMeetingAudience] = useState<MeetingTargetAudience>("all_parents");
  const [editMeetingClassId, setEditMeetingClassId] = useState<string>(classes[0]?.id || "");
  const [editMeetingDate, setEditMeetingDate] = useState(new Date().toISOString().slice(0, 10));
  const [editMeetingStartTime, setEditMeetingStartTime] = useState("18:00");
  const [editMeetingEndTime, setEditMeetingEndTime] = useState("19:30");
  const [editMeetingIsReplayPublic, setEditMeetingIsReplayPublic] = useState(true);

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

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<"all" | "LIVE" | "SCHEDULED" | "ENDED">("all");

  // Revalidation des sessions pour l'administrateur
  useEffect(() => {
    let hiddenSince = 0;

    const reloadSessions = () => {
      fetchAdminAllLiveSessionsAction().then((res) => {
        if (res?.success && res?.data) setSessions(res.data);
      });
    };

    const handleOnline = reloadSessions;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - hiddenSince > 120000) {
          reloadSessions();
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

  // Modale de planification pour l'administrateur
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [scheduleClassId, setScheduleClassId] = useState<string>(classes[0]?.id || "");
  const [scheduleSubjectId, setScheduleSubjectId] = useState<string>("");
  const [scheduleTeacherId, setScheduleTeacherId] = useState<string>(allTeachers[0]?.id || "");
  const [scheduleTitle, setScheduleTitle] = useState("Séance : Approfondissement & Exercices");
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().slice(0, 10));
  const [scheduleStartTime, setScheduleStartTime] = useState("10:00");
  const [scheduleEndTime, setScheduleEndTime] = useState("11:00");

  // Modale d'édition de cours pour l'administrateur
  const [editLiveModalOpen, setEditLiveModalOpen] = useState(false);
  const [editingLive, setEditingLive] = useState(false);
  const [editLiveSessionId, setEditLiveSessionId] = useState("");
  const [editLiveClassId, setEditLiveClassId] = useState<string>(classes[0]?.id || "");
  const [editLiveSubjectId, setEditLiveSubjectId] = useState<string>("");
  const [editLiveTeacherId, setEditLiveTeacherId] = useState<string>(allTeachers[0]?.id || "");
  const [editLiveTitle, setEditLiveTitle] = useState("");
  const [editLiveDate, setEditLiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [editLiveStartTime, setEditLiveStartTime] = useState("10:00");
  const [editLiveEndTime, setEditLiveEndTime] = useState("11:00");

  const adminDisplayName = `Supervision Admin (${admin.firstName || "Admin"} ${admin.lastName || ""})`.trim();

  // Matières de la classe sélectionnée dans la modale
  const availableSubjectsForClass = allSubjects.filter(
    (s) => s.classGroupId === scheduleClassId
  );

  const availableSubjectsForEditClass = allSubjects.filter(
    (s) => s.classGroupId === editLiveClassId
  );

  const openScheduleModal = () => {
    const initialClassId = classes[0]?.id || "";
    setScheduleClassId(initialClassId);

    const classSubjects = allSubjects.filter((s) => s.classGroupId === initialClassId);
    if (classSubjects.length > 0) {
      setScheduleSubjectId(classSubjects[0].id);
      if (classSubjects[0].teacherId) {
        setScheduleTeacherId(classSubjects[0].teacherId);
      } else if (allTeachers.length > 0) {
        setScheduleTeacherId(allTeachers[0].id);
      }
    } else {
      setScheduleSubjectId("");
    }
    setCreateModalOpen(true);
  };

  const handleClassChange = (classId: string) => {
    setScheduleClassId(classId);
    const classSubs = allSubjects.filter((s) => s.classGroupId === classId);
    if (classSubs.length > 0) {
      setScheduleSubjectId(classSubs[0].id);
      if (classSubs[0].teacherId) {
        setScheduleTeacherId(classSubs[0].teacherId);
      }
    } else {
      setScheduleSubjectId("");
    }
  };

  const handleSubjectChange = (subjectId: string) => {
    setScheduleSubjectId(subjectId);
    const matched = allSubjects.find((s) => s.id === subjectId);
    if (matched?.teacherId) {
      setScheduleTeacherId(matched.teacherId);
    }
  };

  // Gestion des changements dans la modale d'édition
  const handleOpenEditLiveSession = (sess: LiveSession) => {
    const classId = sess.subject?.classGroupId || classes[0]?.id || "";
    setEditLiveSessionId(sess.id);
    setEditLiveClassId(classId);
    setEditLiveSubjectId(sess.subjectId || sess.subject?.id || "");
    setEditLiveTeacherId(sess.teacherId || sess.teacher?.id || (allTeachers[0]?.id || ""));
    setEditLiveTitle(sess.title);
    const start = new Date(sess.startTime);
    const end = new Date(sess.endTime);
    setEditLiveDate(sess.startTime.slice(0, 10));
    const pad = (n: number) => String(n).padStart(2, "0");
    setEditLiveStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
    setEditLiveEndTime(`${pad(end.getHours())}:${pad(end.getMinutes())}`);
    setEditLiveModalOpen(true);
  };

  const handleEditClassChange = (classId: string) => {
    setEditLiveClassId(classId);
    const classSubs = allSubjects.filter((s) => s.classGroupId === classId);
    if (classSubs.length > 0) {
      setEditLiveSubjectId(classSubs[0].id);
      if (classSubs[0].teacherId) {
        setEditLiveTeacherId(classSubs[0].teacherId);
      }
    } else {
      setEditLiveSubjectId("");
    }
  };

  const handleEditSubjectChange = (subjectId: string) => {
    setEditLiveSubjectId(subjectId);
    const matched = allSubjects.find((s) => s.id === subjectId);
    if (matched?.teacherId) {
      setEditLiveTeacherId(matched.teacherId);
    }
  };

  // Soumission de la modification par l'admin
  const handleAdminUpdateLiveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLiveSessionId || !editLiveSubjectId || !editLiveTeacherId || !editLiveTitle.trim()) {
      alert("Veuillez sélectionner une classe, une matière et un professeur.");
      return;
    }

    const startObj = new Date(`${editLiveDate}T${editLiveStartTime}:00`);
    const endObj = new Date(`${editLiveDate}T${editLiveEndTime}:00`);

    if (startObj.getTime() < Date.now() - 5 * 60 * 1000) {
      alert("Impossible de reprogrammer une séance dans le passé. Veuillez choisir une date et heure futures.");
      return;
    }

    if (endObj.getTime() <= startObj.getTime()) {
      alert("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }

    setEditingLive(true);
    const res = await updateLiveSessionByAdminAction({
      sessionId: editLiveSessionId,
      subjectId: editLiveSubjectId,
      teacherId: editLiveTeacherId,
      title: editLiveTitle,
      startTime: startObj.toISOString(),
      endTime: endObj.toISOString(),
    });

    if (res.success && res.data) {
      const selectedSubject = allSubjects.find((s) => s.id === editLiveSubjectId);
      const selectedTeacher = allTeachers.find((t) => t.id === editLiveTeacherId);

      setSessions((prev) =>
        prev.map((s) =>
          s.id === editLiveSessionId
            ? {
                ...s,
                subjectId: res.data.subjectId,
                teacherId: res.data.teacherId,
                title: res.data.title,
                startTime: res.data.startTime,
                endTime: res.data.endTime,
                subject: {
                  id: selectedSubject?.id || s.subject?.id || "",
                  name: selectedSubject?.name || s.subject?.name || "",
                  classGroupId: selectedSubject?.classGroupId || s.subject?.classGroupId || "",
                  isMandatory: true,
                  createdAt: s.subject?.createdAt || "",
                  className: selectedSubject?.className || s.subject?.className,
                },
                teacher: selectedTeacher || s.teacher,
              }
            : s
        )
      );
      setEditLiveModalOpen(false);
    } else {
      alert(res.error || "Erreur lors de la modification de la séance.");
    }
    setEditingLive(false);
  };

  // Soumission de la création par l'admin
  const handleAdminCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleSubjectId || !scheduleTeacherId || !scheduleTitle.trim()) {
      alert("Veuillez sélectionner une classe, une matière et un professeur.");
      return;
    }

    const startObj = new Date(`${scheduleDate}T${scheduleStartTime}:00`);
    const endObj = new Date(`${scheduleDate}T${scheduleEndTime}:00`);

    if (startObj.getTime() < Date.now() - 5 * 60 * 1000) {
      alert("Impossible de programmer une séance dans le passé. Veuillez choisir une date et heure futures.");
      return;
    }

    if (endObj.getTime() <= startObj.getTime()) {
      alert("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }

    setCreating(true);
    const startIso = startObj.toISOString();
    const endIso = endObj.toISOString();

    const res = await createLiveSessionByAdminAction({
      subjectId: scheduleSubjectId,
      teacherId: scheduleTeacherId,
      title: scheduleTitle,
      startTime: startIso,
      endTime: endIso,
    });

    if (res.success && res.data) {
      const selectedSubject = allSubjects.find((s) => s.id === scheduleSubjectId);
      const selectedTeacher = allTeachers.find((t) => t.id === scheduleTeacherId);

      const newSess: LiveSession = {
        id: res.data.id,
        subjectId: res.data.subjectId,
        teacherId: res.data.teacherId,
        title: res.data.title,
        startTime: res.data.startTime,
        endTime: res.data.endTime,
        roomName: res.data.roomName,
        status: res.data.status,
        createdAt: res.data.createdAt,
        subject: {
          id: selectedSubject?.id || "",
          name: selectedSubject?.name || "",
          classGroupId: selectedSubject?.classGroupId || "",
          isMandatory: true,
          createdAt: "",
          className: selectedSubject?.className,
        },
        teacher: selectedTeacher,
        attendance: [],
      };

      setSessions([newSess, ...sessions]);
      setCreateModalOpen(false);
    } else {
      alert(res.error || "Erreur lors de la création de la séance.");
    }
    setCreating(false);
  };

  // Suppression d'une séance de cours
  const handleDeleteSession = async (sessionId: string, title: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer définitivement la séance "${title}" ?`)) {
      return;
    }
    const res = await deleteLiveSessionAction(sessionId);
    if (res.success) {
      setSessions(sessions.filter((s) => s.id !== sessionId));
    } else {
      alert(res.error || "Erreur lors de la suppression.");
    }
  };

  // Suppression d'un replay vidéo
  const handleDeleteReplay = async (sessionId: string) => {
    if (!confirm("Voulez-vous vraiment retirer ce replay vidéo de la séance ?")) {
      return;
    }
    const res = await deleteReplayUrlAction(sessionId);
    if (res.success) {
      setSessions(
        sessions.map((s) => (s.id === sessionId ? { ...s, replayUrl: null } : s))
      );
      setSelectedReplaySession(null);
    } else {
      alert(res.error || "Erreur lors du retrait du replay.");
    }
  };

  // Enregistrement d'un replay par l'administrateur
  const handleSaveAdminReplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminReplayModalSession || !adminReplayUrlInput.trim()) return;
    setAdminSavingReplay(true);
    const cleanUrl = adminReplayUrlInput.trim();
    const res = await attachReplayUrlAction({
      sessionId: adminReplayModalSession.id,
      replayUrl: cleanUrl,
      isReplayPublic: adminReplayIsPublic,
    });
    if (res.success) {
      setSessions(
        sessions.map((s) =>
          s.id === adminReplayModalSession.id
            ? { ...s, replayUrl: cleanUrl, isReplayPublic: adminReplayIsPublic, status: "ENDED" }
            : s
        )
      );
      setAdminReplayModalSession(null);
      setAdminReplayUrlInput("");
    } else {
      alert(res.error || "Erreur lors de l'enregistrement du replay.");
    }
    setAdminSavingReplay(false);
  };

  // Basculer la visibilité d'un replay de cours
  const handleToggleLiveSessionReplayVisibility = async (sessionId: string, currentPublic: boolean) => {
    const nextPublic = !currentPublic;
    setTogglingReplayId(sessionId);
    const res = await toggleLiveSessionReplayVisibilityAction(sessionId, nextPublic);
    if (res.success) {
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, isReplayPublic: nextPublic } : s))
      );
      if (selectedReplaySession && selectedReplaySession.id === sessionId) {
        setSelectedReplaySession((prev) => (prev ? { ...prev, isReplayPublic: nextPublic } : null));
      }
    } else {
      alert(res.error || "Erreur lors du changement de visibilité.");
    }
    setTogglingReplayId(null);
  };

  // Basculer la visibilité d'un replay de réunion
  const handleToggleMeetingReplayVisibility = async (meetingId: string, currentPublic: boolean) => {
    const nextPublic = !currentPublic;
    setTogglingReplayId(meetingId);
    const res = await toggleMeetingReplayVisibilityAction(meetingId, nextPublic);
    if (res.success) {
      setMeetings((prev) =>
        prev.map((m) => (m.id === meetingId ? { ...m, isReplayPublic: nextPublic } : m))
      );
      if (selectedMeetingReplay && selectedMeetingReplay.id === meetingId) {
        setSelectedMeetingReplay((prev) => (prev ? { ...prev, isReplayPublic: nextPublic } : null));
      }
    } else {
      alert(res.error || "Erreur lors du changement de visibilité.");
    }
    setTogglingReplayId(null);
  };

  // Filtrage des séances
  const filteredSessions = sessions.filter((s) => {
    const search = searchTerm.toLowerCase();
    const subName = (s.subject?.name || "").toLowerCase();
    const className = (s.subject?.className || "").toLowerCase();
    const teacherName = `${s.teacher?.firstName || ""} ${s.teacher?.lastName || ""}`.toLowerCase();
    const title = s.title.toLowerCase();

    const matchesSearch =
      subName.includes(search) ||
      className.includes(search) ||
      teacherName.includes(search) ||
      title.includes(search);

    const matchesClass =
      selectedClassFilter === "all" || s.subject?.classGroupId === selectedClassFilter || s.subject?.className === selectedClassFilter;

    const matchesStatus =
      selectedStatusFilter === "all" || s.status === selectedStatusFilter;

    return matchesSearch && matchesClass && matchesStatus;
  });

  // Métriques
  const liveCount = sessions.filter((s) => s.status === "LIVE").length;
  const liveMeetingsCount = meetings.filter((m) => m.status === "LIVE").length;
  const scheduledCount = sessions.filter((s) => s.status === "SCHEDULED").length;
  const replaysCount = sessions.filter((s) => !!s.replayUrl).length;

  // Soumission de la création de réunion par l'administrateur
  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingTitle.trim()) {
      alert("Veuillez saisir un titre pour la réunion.");
      return;
    }
    setCreatingMeeting(true);
    const startIso = new Date(`${meetingDate}T${meetingStartTime}:00`).toISOString();
    const endIso = meetingEndTime ? new Date(`${meetingDate}T${meetingEndTime}:00`).toISOString() : undefined;

    const res = await createAdminMeetingAction({
      title: meetingTitle,
      description: meetingDesc,
      targetAudience: meetingAudience,
      classId: (meetingAudience === "class_parents" || meetingAudience === "class_teachers") ? meetingClassId : undefined,
      startTime: startIso,
      endTime: endIso,
    });

    if (res.success && res.data) {
      setMeetings([res.data as AdminMeeting, ...meetings]);
      setCreateMeetingModalOpen(false);
      setMeetingTitle("Assemblée Générale & Échanges Parents");
      setMeetingDesc("");
    } else {
      alert(res.error || "Erreur lors de la création de la réunion.");
    }
    setCreatingMeeting(false);
  };

  const handleUpdateMeetingStatus = async (meetingId: string, status: "SCHEDULED" | "LIVE" | "ENDED") => {
    const res = await updateAdminMeetingStatusAction(meetingId, status);
    if (res.success) {
      setMeetings(meetings.map((m) => (m.id === meetingId ? { ...m, status } : m)));
      if (status === "LIVE") {
        const target = meetings.find((m) => m.id === meetingId);
        if (target) setActiveMeetingSession({ ...target, status: "LIVE" });
      } else if (status === "ENDED" && activeMeetingSession?.id === meetingId) {
        setActiveMeetingSession(null);
      }
    } else {
      alert(res.error || "Erreur de mise à jour du statut.");
    }
  };

  const handleDeleteMeeting = async (meetingId: string, title: string) => {
    if (!confirm(`Voulez-vous supprimer définitivement la réunion "${title}" ?`)) return;
    const res = await deleteAdminMeetingAction(meetingId);
    if (res.success) {
      setMeetings(meetings.filter((m) => m.id !== meetingId));
      if (activeMeetingSession?.id === meetingId) setActiveMeetingSession(null);
    } else {
      alert(res.error || "Erreur lors de la suppression.");
    }
  };

  const handleOpenEditMeeting = (m: AdminMeeting) => {
    setEditingMeeting(m);
    setEditMeetingTitle(m.title);
    setEditMeetingDesc(m.description || "");
    setEditMeetingAudience(m.targetAudience);
    setEditMeetingClassId(m.classGroupId || classes[0]?.id || "");
    const sDate = new Date(m.startTime);
    setEditMeetingDate(m.startTime.slice(0, 10));
    const pad = (n: number) => String(n).padStart(2, "0");
    setEditMeetingStartTime(`${pad(sDate.getHours())}:${pad(sDate.getMinutes())}`);
    if (m.endTime) {
      const eDate = new Date(m.endTime);
      setEditMeetingEndTime(`${pad(eDate.getHours())}:${pad(eDate.getMinutes())}`);
    } else {
      setEditMeetingEndTime("");
    }
    setEditMeetingIsReplayPublic(m.isReplayPublic !== false);
  };

  const handleUpdateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting || !editMeetingTitle.trim() || !editMeetingDate || !editMeetingStartTime) {
      alert("Veuillez remplir les informations obligatoires.");
      return;
    }
    setSavingEditMeeting(true);
    const startIso = new Date(`${editMeetingDate}T${editMeetingStartTime}:00`).toISOString();
    const endIso = editMeetingEndTime ? new Date(`${editMeetingDate}T${editMeetingEndTime}:00`).toISOString() : undefined;

    const res = await updateAdminMeetingAction({
      meetingId: editingMeeting.id,
      title: editMeetingTitle,
      description: editMeetingDesc,
      targetAudience: editMeetingAudience,
      classId: (editMeetingAudience === "class_parents" || editMeetingAudience === "class_teachers") ? editMeetingClassId : undefined,
      startTime: startIso,
      endTime: endIso,
      isReplayPublic: editMeetingIsReplayPublic,
    });

    if (res.success && res.data) {
      setMeetings((prev) => prev.map((m) => (m.id === editingMeeting.id ? res.data! : m)));
      setEditingMeeting(null);
    } else {
      alert(res.error || "Erreur lors de la modification de la réunion.");
    }
    setSavingEditMeeting(false);
  };

  const handleSaveMeetingReplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMeetingReplayModal) return;
    setSavingMeetingReplay(true);
    try {
      const res = await updateMeetingReplayUrlAction(
        editMeetingReplayModal.id,
        editMeetingReplayUrl,
        editMeetingReplayIsPublic
      );
      if (res.success) {
        setMeetings((prev) =>
          prev.map((m) =>
            m.id === editMeetingReplayModal.id
              ? {
                  ...m,
                  replayUrl: editMeetingReplayUrl.trim() || null,
                  isReplayPublic: editMeetingReplayIsPublic,
                  status: editMeetingReplayUrl.trim() ? "ENDED" : m.status,
                }
              : m
          )
        );
        setEditMeetingReplayModal(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingMeetingReplay(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Planning Multi-Rôles */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-navy/5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark font-bold text-xs uppercase tracking-wider mb-1">
            <Shield className="w-3.5 h-3.5 text-turquoise" />
            Espace Direction &amp; Administration
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Planning &amp; Supervision Générale
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Programmez les cours pour les professeurs, lancez des visioconférences pour les parents et supervisez les directs.
          </p>
        </div>

        <div className="flex flex-row items-center gap-3 shrink-0">
          <button
            onClick={() => setCreateMeetingModalOpen(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-3 rounded-2xl shadow-lg shadow-purple-600/20 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
          >
            <Video className="w-4 h-4" />
            <span>Visioconférence (Parents / Profs)</span>
          </button>
          <button
            onClick={openScheduleModal}
            className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-lg shadow-orange/20 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Planifier un Cours</span>
          </button>
        </div>
      </div>

      {/* TABS DE NAVIGATION INTUITIFS */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          onClick={() => handleSelectPlanningTab("classes")}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "classes"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-turquoise/20"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <GraduationCap className={`w-4 h-4 ${planningTab === "classes" ? "text-orange" : "text-navy/40"}`} />
          <span>1. Emploi du Temps des Classes (Supervision)</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "classes" ? "bg-orange/15 text-orange" : "bg-navy/10 text-navy/60"
            }`}
          >
            {sessions.length}
          </span>
          {liveCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-orange animate-ping" />
          )}
        </button>

        <button
          onClick={() => handleSelectPlanningTab("meetings")}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "meetings"
              ? "bg-gradient-to-r from-purple-900 to-indigo-900 text-white shadow-md shadow-purple-900/20"
              : "text-purple-900/70 hover:text-purple-950 hover:bg-purple-50"
          }`}
        >
          <Shield className={`w-4 h-4 ${planningTab === "meetings" ? "text-purple-300" : "text-purple-600"}`} />
          <span>2. Visioconférences &amp; Réunions</span>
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
          onClick={() => handleSelectPlanningTab("availabilities")}
          className={`flex-1 py-3 px-5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
            planningTab === "availabilities"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-teal-400/40"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Clock className={`w-4 h-4 ${planningTab === "availabilities" ? "text-turquoise" : "text-navy/40"}`} />
          <span>3. Disponibilités Profs</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              planningTab === "availabilities" ? "bg-turquoise/15 text-teal-dark" : "bg-navy/10 text-navy/60"
            }`}
          >
            {freeAvailabilities.length}
          </span>
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange block mb-1">
            Cours en Direct Actuellement
          </span>
          <div className="text-3xl font-black text-orange flex items-center gap-2">
            {liveCount}
            {liveCount > 0 && <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />}
          </div>
          <p className="text-xs text-navy/50 mt-1">Séances ouvertes en direct</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-turquoise block mb-1">
            Total Cours Programmés
          </span>
          <div className="text-3xl font-black text-turquoise">{sessions.length}</div>
          <p className="text-xs text-navy/50 mt-1">Séances de cours au planning</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-wider text-navy/50 block mb-1">
            Replays Enregistrés
          </span>
          <div className="text-3xl font-black text-navy">{replaysCount}</div>
          <p className="text-xs text-navy/50 mt-1">Médiathèque vidéo des cours</p>
        </div>
      </div>

      {/* LECTEUR DE SUPERVISION LIVE ACTIF */}
      {activeSupervisionSession && (
        <div className="space-y-4">
          <div className="bg-[#1a2e3b] text-white rounded-3xl p-5 flex items-center justify-between shadow-xl border border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-orange animate-ping" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange bg-orange/20 px-2 py-0.5 rounded-full">
                  Mode Supervision Administrateur
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  {activeSupervisionSession.subject?.name} — {activeSupervisionSession.title}
                </h3>
                <p className="text-xs text-white/60">
                  Classe : {activeSupervisionSession.subject?.className} • Professeur : {activeSupervisionSession.teacher?.firstName} {activeSupervisionSession.teacher?.lastName}
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveSupervisionSession(null)}
              className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5 text-red-400" />
              Quitter la supervision
            </button>
          </div>

          <JitsiEmbed
            roomName={activeSupervisionSession.roomName}
            sessionId={activeSupervisionSession.id}
            displayName={adminDisplayName}
            title={`[Supervision] ${activeSupervisionSession.subject?.name} • ${activeSupervisionSession.title}`}
            isTeacher={false}
            onLeave={() => setActiveSupervisionSession(null)}
          />
        </div>
      )}

      {/* LECTEUR DE REUNION INSTITUTIONNELLE LIVE ACTIF */}
      {activeMeetingSession && (
        <div className="space-y-4">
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
                  Audience : {
                    activeMeetingSession.targetAudience === "all_parents"
                      ? "👨‍👩‍👧 Tous les Parents d'élèves"
                      : activeMeetingSession.targetAudience === "class_parents"
                      ? `🏫 Parents (${activeMeetingSession.class?.name || "Classe"})`
                      : activeMeetingSession.targetAudience === "all_teachers"
                      ? "🧑‍🏫 Tous les Enseignants"
                      : activeMeetingSession.targetAudience === "class_teachers"
                      ? `🎓 Équipe Pédagogique (${activeMeetingSession.class?.name || "Classe"})`
                      : "🛡️ Direction"
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleUpdateMeetingStatus(activeMeetingSession.id, "ENDED")}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Clôturer la réunion
              </button>
              <button
                onClick={() => setActiveMeetingSession(null)}
                className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5 text-red-400" />
                Quitter
              </button>
            </div>
          </div>

          <JitsiEmbed
            roomName={activeMeetingSession.roomName}
            sessionId={activeMeetingSession.id}
            displayName={adminDisplayName}
            title={activeMeetingSession.title}
            isTeacher={true}
            onLeave={() => setActiveMeetingSession(null)}
          />
        </div>
      )}

      {/* 1. ONGLET : EMPLOI DU TEMPS DES CLASSES */}
      {planningTab === "classes" && !activeSupervisionSession && !activeMeetingSession && (
        <div className="space-y-6">
          {/* Switcher vue Emploi du Temps vs Vue Cartes */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-navy/10 shadow-xs">
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setAdminViewMode("timetable")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  adminViewMode === "timetable"
                    ? "bg-navy text-white shadow-xs"
                    : "text-navy/60 hover:text-navy"
                }`}
              >
                📅 Emploi du Temps Hebdomadaire (Modifiable)
              </button>
              <button
                type="button"
                onClick={() => setAdminViewMode("cards")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  adminViewMode === "cards"
                    ? "bg-navy text-white shadow-xs"
                    : "text-navy/60 hover:text-navy"
                }`}
              >
                📋 Vue Cartes &amp; Filtres ({sessions.length})
              </button>
            </div>
          </div>

          {/* VUE 1 : EMPLOI DU TEMPS HEBDOMADAIRE MODIFIABLE (FIGMA MAQUETTE) */}
          {adminViewMode === "timetable" && (
            <WeeklyTimetable
              title="Planning des Classes & Emploi du Temps"
              subtitle="Consultez, modifiez, ajoutez ou supprimez les séances d'emploi du temps"
              sessions={sessions}
              role="ADMIN"
              isEditable={true}
              hideHeaderCreateButton={true}
              onAddSession={(newSess) => {
                setSessions((prev) => [newSess as LiveSession, ...prev]);
              }}
              onUpdateSession={(updatedSess) => {
                setSessions((prev) =>
                  prev.map((s) => (s.id === updatedSess.id ? updatedSess : s))
                );
              }}
              onDeleteSession={(sessionId) => {
                setSessions((prev) => prev.filter((s) => s.id !== sessionId));
              }}
              onJoinSession={(sess) => setActiveSupervisionSession(sess)}
              availableClasses={classes}
              availableTeachers={allTeachers}
              availableSubjects={allSubjects}
              selectedClassId={selectedClassFilter}
              onSelectClassId={setSelectedClassFilter}
            />
          )}

          {/* VUE 2 : SEARCH, FILTRES & CARTES */}
          {adminViewMode === "cards" && (
            <>
              {/* Search & Filters */}
              <div className="bg-white rounded-3xl p-4 border border-navy/5 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-navy/40 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher par matière, prof, titre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise focus:bg-white outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Status filter */}
              <div className="flex items-center gap-1 bg-blue-vlight p-1 rounded-xl">
                <button
                  onClick={() => setSelectedStatusFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStatusFilter === "all" ? "bg-navy text-white" : "text-navy/60 hover:text-navy"
                  }`}
                >
                  Tous
                </button>
                <button
                  onClick={() => setSelectedStatusFilter("LIVE")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStatusFilter === "LIVE" ? "bg-orange text-white" : "text-navy/60 hover:text-navy"
                  }`}
                >
                  En direct
                </button>
                <button
                  onClick={() => setSelectedStatusFilter("SCHEDULED")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStatusFilter === "SCHEDULED" ? "bg-turquoise text-white" : "text-navy/60 hover:text-navy"
                  }`}
                >
                  Programmés
                </button>
                <button
                  onClick={() => setSelectedStatusFilter("ENDED")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStatusFilter === "ENDED" ? "bg-navy/80 text-white" : "text-navy/60 hover:text-navy"
                  }`}
                >
                  Terminés
                </button>
              </div>

              {/* Class filter */}
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="bg-blue-vlight border border-navy/10 px-3 py-2 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
              >
                <option value="all">Toutes les classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sessions Grid */}
          {filteredSessions.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
              <CalendarIcon className="w-12 h-12 text-navy/30 mx-auto" />
              <h3 className="text-lg font-black text-navy">Aucun cours trouvé</h3>
              <p className="text-xs text-navy/60 max-w-sm mx-auto">
                Modifiez vos filtres ou planifiez une nouvelle séance pour un professeur.
              </p>
              <button
                onClick={openScheduleModal}
                className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shadow-orange/20 cursor-pointer inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Planifier un cours
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSessions.map((sess) => {
                const startDateObj = new Date(sess.startTime);
                const isLive = sess.status === "LIVE";
                const isEnded = sess.status === "ENDED";
                const teacherName = sess.teacher
                  ? `${sess.teacher.firstName || ""} ${sess.teacher.lastName || ""}`.trim()
                  : "Professeur";

                const presentCount = (sess.attendance || []).filter((a) => a.present).length;
                const totalInClass = sess.attendance?.length || 0;

                return (
                  <div
                    key={sess.id}
                    className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                          {sess.subject?.name || "Matière"}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                              isLive
                                ? "bg-orange text-white shadow-sm"
                                : isEnded
                                ? "bg-navy/5 text-navy/40"
                                : "bg-blue-100 text-sky-800"
                            }`}
                          >
                            {isLive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                            {isLive ? "En direct" : isEnded ? "Terminé" : "Programmé"}
                          </span>

                          <button
                            onClick={() => handleOpenEditLiveSession(sess)}
                            className="p-1 rounded-lg text-navy/30 hover:text-turquoise hover:bg-turquoise/10 transition-colors cursor-pointer"
                            title="Modifier la séance"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteSession(sess.id, sess.title)}
                            className="p-1 rounded-lg text-navy/30 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Supprimer définitivement la séance"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-bold text-navy text-base mb-1">{sess.title}</h4>
                      <div className="text-xs font-bold text-turquoise mb-3">
                        Classe : {sess.subject?.className || "Groupe"}
                      </div>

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
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-turquoise" />
                          <span>
                            {startDateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-navy/5 space-y-2">
                      {isLive && (
                        <button
                          onClick={() => setActiveSupervisionSession(sess)}
                          className="w-full bg-orange hover:bg-orange/90 text-white font-black text-xs py-3 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                        >
                          <Eye className="w-4 h-4" />
                          Rejoindre la séance (Supervision)
                        </button>
                      )}

                      {sess.replayUrl && (
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-navy/[0.03] border border-navy/5 text-[11px]">
                          <div className="flex items-center gap-1.5 font-bold">
                            {sess.isReplayPublic !== false ? (
                              <>
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-emerald-700">Replay Public (Élèves)</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                <span className="text-amber-700 font-bold">Replay Masqué (Privé)</span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleLiveSessionReplayVisibility(sess.id, sess.isReplayPublic !== false)}
                            disabled={togglingReplayId === sess.id}
                            className={`px-2 py-0.5 rounded-lg font-bold text-[10px] transition-all flex items-center gap-1 cursor-pointer ${
                              sess.isReplayPublic !== false
                                ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                                : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            }`}
                            title={sess.isReplayPublic !== false ? "Masquer aux élèves" : "Rendre public aux élèves"}
                          >
                            {sess.isReplayPublic !== false ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>Masquer</span>
                              </>
                            ) : (
                              <>
                                <Globe className="w-3 h-3" />
                                <span>Publier</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {sess.replayUrl ? (
                          <>
                            <button
                              onClick={() => setSelectedReplaySession(sess)}
                              className="flex-1 bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-white" />
                              Voir Replay
                            </button>
                            <button
                              onClick={() => {
                                setAdminReplayModalSession(sess);
                                setAdminReplayUrlInput(sess.replayUrl || "");
                                setAdminReplayIsPublic(sess.isReplayPublic !== false);
                              }}
                              className="px-3 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-dark font-bold text-xs rounded-xl border border-turquoise/30 transition-all flex items-center justify-center gap-1 cursor-pointer"
                              title="Modifier l'URL ou la visibilité du replay"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Modifier
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setAdminReplayModalSession(sess);
                              setAdminReplayUrlInput("");
                              setAdminReplayIsPublic(true);
                            }}
                            className="flex-1 bg-orange/10 hover:bg-orange/20 text-orange font-bold text-xs py-2.5 rounded-xl border border-orange/20 transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Ajouter Replay
                          </button>
                        )}

                        <button
                          onClick={() => setSelectedAttendanceSession(sess)}
                          className="px-3.5 py-2.5 bg-blue-vlight hover:bg-navy/10 text-navy font-bold text-xs rounded-xl border border-navy/10 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Feuille d'émargement"
                        >
                          <Users className="w-3.5 h-3.5 text-teal-dark" />
                          <span>{presentCount}/{totalInClass}</span>
                        </button>
                      </div>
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

      {/* 2. ONGLET : VISIOCONFÉRENCES & RÉUNIONS INSTITUTIONNELLES */}
      {planningTab === "meetings" && !activeMeetingSession && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-navy flex items-center gap-2">
              <Video className="w-5 h-5 text-purple-600" />
              <span>Visioconférences &amp; Assemblées ({meetings.length})</span>
            </h3>
            <button
              onClick={() => setCreateMeetingModalOpen(true)}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouvelle Visioconférence</span>
            </button>
          </div>

          {meetings.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                <Video className="w-7 h-7" />
              </div>
              <h4 className="text-base font-black text-navy">Aucune visioconférence programmée</h4>
              <p className="text-xs text-navy/50 max-w-sm mx-auto">
                Créez une réunion pour les parents d&apos;élèves, un conseil pédagogique pour les professeurs ou un point de direction.
              </p>
              <button
                onClick={() => setCreateMeetingModalOpen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Programmer la Première Réunion
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {meetings.map((m) => {
                const startDate = new Date(m.startTime);
                const isLive = m.status === "LIVE";
                const isEnded = m.status === "ENDED";

                const audienceLabel =
                  m.targetAudience === "all_parents"
                    ? "👨‍👩‍👧 Tous les Parents"
                    : m.targetAudience === "class_parents"
                    ? `🏫 Parents — ${m.class?.name || "Classe"}`
                    : m.targetAudience === "all_teachers"
                    ? "🧑‍🏫 Tous les Profs"
                    : m.targetAudience === "class_teachers"
                    ? `🎓 Équipe Profs — ${m.class?.name || "Classe"}`
                    : "🛡️ Direction";

                return (
                  <div
                    key={m.id}
                    className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                          {audienceLabel}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {isLive ? (
                            <span className="text-[10px] font-black text-white bg-orange px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> En Direct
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

                          <button
                            onClick={() => handleOpenEditMeeting(m)}
                            className="p-1 rounded-lg text-navy/30 hover:text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Modifier cette visioconférence"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteMeeting(m.id, m.title)}
                            className="p-1 rounded-lg text-navy/30 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Supprimer la réunion"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-bold text-navy text-base mb-1.5">{m.title}</h4>
                      {m.description && (
                        <p className="text-xs text-navy/60 line-clamp-2 mb-3 leading-relaxed">
                          {m.description}
                        </p>
                      )}

                      <div className="space-y-1.5 text-xs text-navy/60 pt-2 border-t border-navy/5">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-purple-600" />
                          <span>
                            {startDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} •{" "}
                            {startDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-navy/40 shrink-0" />
                          <span>Organisé par : <strong className="text-navy">{getMeetingOrganizerLabel(m)}</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-navy/5 space-y-2">
                      {!isEnded && (
                        <button
                          type="button"
                          onClick={() => {
                            if (m.status !== "LIVE") {
                              handleUpdateMeetingStatus(m.id, "LIVE");
                            } else {
                              setActiveMeetingSession(m);
                            }
                          }}
                          className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md shadow-purple-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Video className="w-4 h-4" />
                          <span>{isLive ? "Rejoindre le Direct 🎥" : "Lancer la Visioconférence 🎥"}</span>
                        </button>
                      )}

                      {isLive && (
                        <button
                          type="button"
                          onClick={() => handleUpdateMeetingStatus(m.id, "ENDED")}
                          className="w-full py-2 rounded-xl bg-navy/5 hover:bg-navy/10 text-navy/70 text-xs font-bold transition-all cursor-pointer"
                        >
                          Clôturer la réunion
                        </button>
                      )}

                      {/* Replay vidéo de la réunion */}
                      {m.replayUrl && (
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-navy/[0.03] border border-navy/5 text-[11px]">
                          <div className="flex items-center gap-1.5 font-bold">
                            {m.isReplayPublic !== false ? (
                              <>
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-emerald-700">Replay Public (Invités)</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                <span className="text-amber-700 font-bold">Replay Masqué (Direction)</span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMeetingReplayVisibility(m.id, m.isReplayPublic !== false)}
                            disabled={togglingReplayId === m.id}
                            className={`px-2 py-0.5 rounded-lg font-bold text-[10px] transition-all flex items-center gap-1 cursor-pointer ${
                              m.isReplayPublic !== false
                                ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                                : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            }`}
                            title={m.isReplayPublic !== false ? "Masquer aux invités" : "Rendre public aux invités"}
                          >
                            {m.isReplayPublic !== false ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>Masquer</span>
                              </>
                            ) : (
                              <>
                                <Globe className="w-3 h-3" />
                                <span>Publier</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        {m.replayUrl ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedMeetingReplay(m)}
                              className="flex-1 bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-white" />
                              <span>Voir Replay</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditMeetingReplayModal(m);
                                setEditMeetingReplayUrl(m.replayUrl || "");
                                setEditMeetingReplayIsPublic(m.isReplayPublic !== false);
                              }}
                              className="px-3 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-dark font-bold text-xs rounded-xl border border-turquoise/30 transition-all flex items-center justify-center gap-1 cursor-pointer"
                              title="Modifier l'URL ou la visibilité du replay"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Modifier</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditMeetingReplayModal(m);
                              setEditMeetingReplayUrl("");
                              setEditMeetingReplayIsPublic(true);
                            }}
                            className="w-full bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs py-2.5 rounded-xl border border-purple-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Ajouter Replay Enregistré</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 3 : DISPONIBILITÉS DES PROFESSEURS */}
      {planningTab === "availabilities" && !activeSupervisionSession && !activeMeetingSession && (
        <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy/5 pb-4">
            <div>
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <Clock className="w-5 h-5 text-turquoise" />
                Disponibilités Hebdomadaires des Professeurs
              </h2>
              <p className="text-xs text-navy/60 mt-0.5">
                Consultez les créneaux déclarés par chaque enseignant et cliquez sur &laquo;&nbsp;Planifier&nbsp;&raquo; pour créer une séance directement.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={availTeacherFilter}
                onChange={(e) => setAvailTeacherFilter(e.target.value)}
                className="px-3 py-2 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
              >
                <option value="all">Tous les professeurs ({allTeachers.length})</option>
                {allTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {`${t.firstName || ""} ${t.lastName || ""}`.trim() || t.email}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={refreshAvailabilities}
                disabled={loadingAvailabilities}
                className="px-3 py-2 rounded-xl bg-blue-vlight/70 hover:bg-blue-vlight text-navy text-xs font-bold border border-navy/10 cursor-pointer disabled:opacity-50"
              >
                {loadingAvailabilities ? "..." : "Actualiser"}
              </button>
            </div>
          </div>

          {(() => {
            const filtered = freeAvailabilities.filter(
              (a) => availTeacherFilter === "all" || a.teacherId === availTeacherFilter
            );
            if (filtered.length === 0) {
              return (
                <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-navy/15 space-y-2">
                  <Clock className="w-8 h-8 text-navy/25 mx-auto" />
                  <p className="text-sm font-bold text-navy/70">Aucune disponibilité enregistrée</p>
                  <p className="text-xs text-navy/50">
                    Les enseignants peuvent saisir leurs créneaux depuis leur espace &laquo;&nbsp;Mes Disponibilités&nbsp;&raquo;.
                  </p>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {AVAIL_DAYS.map((day) => {
                  const daySlots = filtered.filter((a) => Number(a.dayOfWeek) === day.value);
                  if (daySlots.length === 0) return null;
                  return (
                    <div
                      key={day.value}
                      className="rounded-2xl border border-navy/10 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-navy/5 pb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-navy">
                          {day.label}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-turquoise/15 text-teal-dark">
                          {daySlots.length} créneau{daySlots.length > 1 ? "x" : ""}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {daySlots.map((slot) => {
                          const teacherName = slot.teacher
                            ? `${slot.teacher.firstName || ""} ${slot.teacher.lastName || ""}`.trim() || slot.teacher.pseudo
                            : "Professeur";
                          return (
                            <div
                              key={slot.id}
                              className="bg-white rounded-xl p-3 border border-navy/10 shadow-2xs space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-black text-navy">{teacherName}</div>
                                  <div className="text-[11px] font-bold text-teal-dark flex items-center gap-1 mt-0.5">
                                    <Clock3 className="w-3 h-3" />
                                    {slot.startTime} – {slot.endTime}
                                  </div>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-blue-vlight text-navy/70">
                                  {slot.mode || "PRESENTIEL"}
                                </span>
                              </div>
                              {slot.note && (
                                <p className="text-[11px] text-navy/60">{slot.note}</p>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const initialClassId = classes[0]?.id || "";
                                  setScheduleClassId(initialClassId);
                                  const classSubjects = allSubjects.filter(
                                    (s) => s.classGroupId === initialClassId
                                  );
                                  if (classSubjects[0]) {
                                    setScheduleSubjectId(classSubjects[0].id);
                                    setScheduleTitle(`Séance : ${classSubjects[0].name}`);
                                  }
                                  setScheduleTeacherId(slot.teacherId);
                                  setScheduleDate(getNextDateForDayOfWeek(Number(slot.dayOfWeek)));
                                  setScheduleStartTime(slot.startTime);
                                  setScheduleEndTime(slot.endTime);
                                  setCreateModalOpen(true);
                                }}
                                className="w-full py-1.5 px-3 rounded-lg bg-orange/10 hover:bg-orange hover:text-white text-orange text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Planifier une séance
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* MODALE : PROGRAMMER UNE RÉUNION INSTITUTIONNELLE */}
      {createMeetingModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl space-y-4 border border-navy/10 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-navy/5 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-black">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-navy">Programmer une Visioconférence</h3>
                  <p className="text-xs text-navy/50">Pour les parents, professeurs ou direction</p>
                </div>
              </div>
              <button
                onClick={() => setCreateMeetingModalOpen(false)}
                className="p-1.5 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Titre de la réunion *</label>
                <input
                  type="text"
                  required
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="Ex: Assemblée Générale des Parents, Conseil de Classe..."
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Audience Cible *</label>
                <select
                  value={meetingAudience}
                  onChange={(e) => setMeetingAudience(e.target.value as MeetingTargetAudience)}
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none focus:border-purple-600 cursor-pointer"
                >
                  <option value="all_parents">👨‍👩‍👧 Tous les Parents d&apos;Élèves de l&apos;École</option>
                  <option value="class_parents">🏫 Parents d&apos;une Classe Spécifique</option>
                  <option value="all_teachers">🧑‍🏫 Tous les Enseignants</option>
                  <option value="class_teachers">🎓 Équipe Pédagogique d&apos;une Classe</option>
                  <option value="direction_only">🛡️ Réunion de Direction (Admins &amp; Super Admin)</option>
                </select>
              </div>

              {(meetingAudience === "class_parents" || meetingAudience === "class_teachers") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy">Classe Concernée *</label>
                  <select
                    value={meetingClassId}
                    onChange={(e) => setMeetingClassId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none focus:border-purple-600 cursor-pointer"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Ordre du jour / Description</label>
                <textarea
                  rows={2}
                  value={meetingDesc}
                  onChange={(e) => setMeetingDesc(e.target.value)}
                  placeholder="Points abordés, organisation, questions..."
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-navy">Date *</label>
                  <input
                    type="date"
                    required
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full px-3 py-2 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-navy">Heure début *</label>
                  <input
                    type="time"
                    required
                    value={meetingStartTime}
                    onChange={(e) => setMeetingStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-navy">Heure fin</label>
                  <input
                    type="time"
                    value={meetingEndTime}
                    onChange={(e) => setMeetingEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setCreateMeetingModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingMeeting}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {creatingMeeting ? "Programmation..." : "Créer la Réunion 🎥"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : Planifier un cours pour un professeur */}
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
                  <p className="text-xs text-navy/60">Programmation pour une classe et un enseignant</p>
                </div>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdminCreateSession} className="space-y-4">
              {/* 1. Choix de la classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  1. Classe / Groupe
                </label>
                <select
                  value={scheduleClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({typeof c.level === "string" ? c.level : c.level?.labelFr || c.level?.code || ""})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Choix de la matière */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  2. Matière
                </label>
                <select
                  value={scheduleSubjectId}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {availableSubjectsForClass.length === 0 ? (
                    <option value="">Aucune matière pour cette classe</option>
                  ) : (
                    availableSubjectsForClass.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.teacherName ? `— Assigné à : ${s.teacherName}` : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* 3. Choix du professeur */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  3. Professeur Responsable
                </label>
                <select
                  value={scheduleTeacherId}
                  onChange={(e) => setScheduleTeacherId(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {allTeachers.map((t) => {
                    const name = `${t.firstName || ""} ${t.lastName || ""}`.trim() || t.email;
                    const email = t.email ? ` (${t.email})` : "";
                    return (
                      <option key={t.id} value={t.id}>
                        {name}{email}
                      </option>
                    );
                  })}
                </select>
                {(() => {
                  const teacherSlots = freeAvailabilities.filter((a) => a.teacherId === scheduleTeacherId);
                  if (teacherSlots.length === 0) {
                    return (
                      <p className="text-[10px] text-navy/45 mt-1.5">
                        Aucune disponibilité déclarée par ce professeur.
                      </p>
                    );
                  }
                  return (
                    <div className="mt-2 space-y-1">
                      <span className="text-[10px] font-bold text-teal-dark uppercase">
                        Créneaux disponibles (cliquez pour appliquer) :
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {teacherSlots.map((slot) => {
                          const dLabel = AVAIL_DAYS.find((d) => d.value === Number(slot.dayOfWeek))?.label?.slice(0, 3) || `J${slot.dayOfWeek}`;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => {
                                setScheduleDate(getNextDateForDayOfWeek(Number(slot.dayOfWeek)));
                                setScheduleStartTime(slot.startTime);
                                setScheduleEndTime(slot.endTime);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-turquoise hover:text-white text-teal-dark border border-teal-200 text-[10px] font-bold transition-all cursor-pointer"
                            >
                              {dLabel} {slot.startTime}–{slot.endTime}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* 4. Titre de la séance */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  4. Titre du Cours
                </label>
                <input
                  type="text"
                  required
                  value={scheduleTitle}
                  onChange={(e) => setScheduleTitle(e.target.value)}
                  placeholder="Ex : Séance 2 : Nombres &amp; Calculs"
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              {/* 5. Date & Horaires */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Début
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduleStartTime}
                    onChange={(e) => setScheduleStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Fin
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduleEndTime}
                    onChange={(e) => setScheduleEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || !scheduleSubjectId}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {creating ? "Programmation..." : "Programmer la séance ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : Modifier un Cours en Direct (Admin) */}
      {editLiveModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-turquoise/10 text-turquoise flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-navy">Modifier la Séance</h3>
                  <p className="text-xs text-navy/60">Gestion et mise à jour des horaires</p>
                </div>
              </div>
              <button
                onClick={() => setEditLiveModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdminUpdateLiveSession} className="space-y-4">
              {/* 1. Choix de la classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  1. Classe / Groupe
                </label>
                <select
                  value={editLiveClassId}
                  onChange={(e) => handleEditClassChange(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({typeof c.level === "string" ? c.level : c.level?.labelFr || c.level?.code || ""})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Choix de la matière */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  2. Matière
                </label>
                <select
                  value={editLiveSubjectId}
                  onChange={(e) => handleEditSubjectChange(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {availableSubjectsForEditClass.length === 0 ? (
                    <option value="">Aucune matière pour cette classe</option>
                  ) : (
                    availableSubjectsForEditClass.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.teacherName ? `— Assigné à : ${s.teacherName}` : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* 3. Choix du professeur */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  3. Professeur Responsable
                </label>
                <select
                  value={editLiveTeacherId}
                  onChange={(e) => setEditLiveTeacherId(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {allTeachers.map((t) => {
                    const name = `${t.firstName || ""} ${t.lastName || ""}`.trim() || t.email;
                    const email = t.email ? ` (${t.email})` : "";
                    return (
                      <option key={t.id} value={t.id}>
                        {name}{email}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* 4. Titre de la séance */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  4. Titre du Cours
                </label>
                <input
                  type="text"
                  required
                  value={editLiveTitle}
                  onChange={(e) => setEditLiveTitle(e.target.value)}
                  placeholder="Ex : Séance 2 : Nombres &amp; Calculs"
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              {/* 5. Date & Horaires */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={editLiveDate}
                    onChange={(e) => setEditLiveDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Début
                  </label>
                  <input
                    type="time"
                    required
                    value={editLiveStartTime}
                    onChange={(e) => setEditLiveStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Fin
                  </label>
                  <input
                    type="time"
                    required
                    value={editLiveEndTime}
                    onChange={(e) => setEditLiveEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setEditLiveModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={editingLive || !editLiveSubjectId}
                  className="bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-turquoise/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {editingLive ? "Enregistrement..." : "Enregistrer les modifications ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : Lecteur Replay Vidéo Admin */}
      {selectedReplaySession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Supervision Replay Vidéo
                </span>
                <h3 className="text-xl font-black text-navy">{selectedReplaySession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedReplaySession.subject?.name} • {selectedReplaySession.subject?.className} • Prof: {selectedReplaySession.teacher?.firstName} {selectedReplaySession.teacher?.lastName}
                </p>
              </div>
              <button
                onClick={() => setSelectedReplaySession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative">
              {selectedReplaySession.replayUrl ? (
                <ReplayPlayer
                  src={selectedReplaySession.replayUrl}
                  title={`${selectedReplaySession.subject?.name} • ${selectedReplaySession.title}`}
                />
              ) : (
                <div className="text-white/40 text-xs bg-navy w-full h-full flex items-center justify-center">
                  Aucune vidéo disponible
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleLiveSessionReplayVisibility(selectedReplaySession.id, selectedReplaySession.isReplayPublic !== false)}
                  disabled={togglingReplayId === selectedReplaySession.id}
                  className={`text-xs font-bold px-3 py-2 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedReplaySession.isReplayPublic !== false
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                  }`}
                  title="Modifier la visibilité pour les élèves"
                >
                  {selectedReplaySession.isReplayPublic !== false ? (
                    <>
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Visible par les Élèves</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Masqué aux Élèves (Privé)</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleDeleteReplay(selectedReplaySession.id)}
                  className="text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Supprimer
                </button>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={selectedReplaySession.replayUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-teal-dark hover:underline flex items-center gap-1.5"
                >
                  Plein écran ➔
                </a>
                <button
                  onClick={() => setSelectedReplaySession(null)}
                  className="bg-navy text-white font-bold text-xs px-6 py-2.5 rounded-xl hover:bg-navy/90 transition-colors cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALE : Feuille d'émargement */}
      {selectedAttendanceSession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  Feuille d&apos;Émargement
                </span>
                <h3 className="text-xl font-black text-navy">{selectedAttendanceSession.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedAttendanceSession.subject?.name} • {selectedAttendanceSession.subject?.className}
                </p>
              </div>
              <button
                onClick={() => setSelectedAttendanceSession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(!selectedAttendanceSession.attendance || selectedAttendanceSession.attendance.length === 0) ? (
                <div className="text-center py-6 text-xs text-navy/40">
                  Aucun élève inscrit pour cette séance.
                </div>
              ) : (
                selectedAttendanceSession.attendance.map((att) => {
                  const studentName = att.student
                    ? `${att.student.firstName || ""} ${att.student.lastName || ""}`.trim() || att.student.email
                    : "Élève";

                  const isScheduled = selectedAttendanceSession.status === "SCHEDULED";
                  const isLive = selectedAttendanceSession.status === "LIVE";

                  let statusBadgeText = "Absent";
                  let statusBg = "bg-red-50/40 border-red-200";
                  let iconBg = "bg-red-200 text-red-700";
                  let icon = <XCircle className="w-4 h-4" />;

                  if (att.present) {
                    statusBadgeText = "Présent";
                    statusBg = "bg-teal-50/60 border-turquoise/30";
                    iconBg = "bg-turquoise text-white";
                    icon = <CheckCircle2 className="w-4 h-4" />;
                  } else if (isScheduled) {
                    statusBadgeText = "Inscrit — En attente du démarrage";
                    statusBg = "bg-blue-50/50 border-sky-200";
                    iconBg = "bg-sky-100 text-sky-700";
                    icon = <Clock3 className="w-4 h-4" />;
                  } else if (isLive) {
                    statusBadgeText = "En attente de connexion";
                    statusBg = "bg-amber-50/50 border-amber-200";
                    iconBg = "bg-amber-100 text-amber-700";
                    icon = <Clock className="w-4 h-4" />;
                  }

                  return (
                    <div
                      key={att.studentId}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between ${statusBg}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold ${iconBg}`}
                        >
                          {icon}
                        </div>
                        <div>
                          <div className="font-bold text-navy text-xs">{studentName}</div>
                          <div className="text-[10px] text-navy/60 font-medium">{statusBadgeText}</div>
                        </div>
                      </div>

                      {att.present && att.markedAt && (
                        <span className="text-[10px] text-teal-dark font-bold font-mono">
                          {new Date(att.markedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <button
              onClick={() => setSelectedAttendanceSession(null)}
              className="w-full bg-navy text-white font-bold text-xs py-3 rounded-xl hover:bg-navy/90 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* MODALE : Ajouter / Modifier Replay Admin */}
      {adminReplayModalSession && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  Administration • Replay
                </span>
                <h3 className="text-xl font-black text-navy">
                  {adminReplayModalSession.replayUrl ? "Modifier le Replay" : "Ajouter un Replay Vidéo"}
                </h3>
                <p className="text-xs text-navy/60">
                  {adminReplayModalSession.subject?.name} • {adminReplayModalSession.title}
                </p>
              </div>
              <button
                onClick={() => setAdminReplayModalSession(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdminReplay} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  URL / Lien Direct du Replay (Lien vidéo, YouTube, Drive...)
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={adminReplayUrlInput}
                  onChange={(e) => setAdminReplayUrlInput(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              {/* Toggle Visibilité Replay */}
              <div className="p-3.5 rounded-2xl bg-blue-vlight/50 border border-navy/10 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-navy block">Visibilité pour les Élèves</span>
                  <span className="text-[11px] text-navy/60 block">
                    {adminReplayIsPublic
                      ? "Public — Accessible aux élèves et parents de la classe"
                      : "Masqué — Visible uniquement par la direction & le professeur"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminReplayIsPublic(!adminReplayIsPublic)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    adminReplayIsPublic
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-amber-100 text-amber-800 border border-amber-300"
                  }`}
                >
                  {adminReplayIsPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {adminReplayIsPublic ? "Public" : "Masqué"}
                </button>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setAdminReplayModalSession(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={adminSavingReplay || !adminReplayUrlInput.trim()}
                  className="bg-turquoise hover:bg-turquoise/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-turquoise/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {adminSavingReplay ? "Enregistrement..." : "Enregistrer & Valider ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODALE : Lecteur Replay Réunion Institutionnelle */}
      {selectedMeetingReplay && selectedMeetingReplay.replayUrl && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-4 max-h-[96vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                  Replay Visioconférence • Direction
                </span>
                <h3 className="text-lg sm:text-xl font-black text-navy">{selectedMeetingReplay.title}</h3>
                <p className="text-xs text-navy/60">
                  {selectedMeetingReplay.description || "Enregistrement de la visioconférence"}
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMeetingReplayVisibility(selectedMeetingReplay.id, selectedMeetingReplay.isReplayPublic !== false)}
                  disabled={togglingReplayId === selectedMeetingReplay.id}
                  className={`text-xs font-bold px-3 py-2 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedMeetingReplay.isReplayPublic !== false
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                  }`}
                  title="Modifier la visibilité pour les invités"
                >
                  {selectedMeetingReplay.isReplayPublic !== false ? (
                    <>
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Visible aux Invités</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Masqué (Direction uniquement)</span>
                    </>
                  )}
                </button>
              </div>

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

      {/* MODALE : Ajouter / Modifier Replay Réunion */}
      {editMeetingReplayModal && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                  Visioconférence • Replay
                </span>
                <h3 className="text-xl font-black text-navy">
                  {editMeetingReplayModal.replayUrl ? "Modifier le Replay" : "Ajouter un Replay Vidéo"}
                </h3>
                <p className="text-xs text-navy/60">{editMeetingReplayModal.title}</p>
              </div>
              <button
                onClick={() => setEditMeetingReplayModal(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeetingReplay} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  URL / Lien Direct du Replay (Lien vidéo, YouTube, Drive...)
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={editMeetingReplayUrl}
                  onChange={(e) => setEditMeetingReplayUrl(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-purple-600 focus:bg-white outline-none"
                />
              </div>

              {/* Toggle Visibilité Replay Réunion */}
              <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-100 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-navy block">Visibilité pour les Invités</span>
                  <span className="text-[11px] text-navy/60 block">
                    {editMeetingReplayIsPublic
                      ? "Public — Accessible aux invités et parents"
                      : "Masqué — Visible uniquement par la direction"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditMeetingReplayIsPublic(!editMeetingReplayIsPublic)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    editMeetingReplayIsPublic
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-amber-100 text-amber-800 border border-amber-300"
                  }`}
                >
                  {editMeetingReplayIsPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {editMeetingReplayIsPublic ? "Public" : "Masqué"}
                </button>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setEditMeetingReplayModal(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingMeetingReplay || !editMeetingReplayUrl.trim()}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                  {savingMeetingReplay ? "Enregistrement..." : "Enregistrer & Valider ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : MODIFIER UNE RÉUNION INSTITUTIONNELLE */}
      {editingMeeting && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl space-y-4 border border-navy/10 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-navy/5 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-black">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-navy">Modifier la Visioconférence</h3>
                  <p className="text-xs text-navy/50">Mettre à jour les horaires, l&apos;audience ou les paramètres</p>
                </div>
              </div>
              <button
                onClick={() => setEditingMeeting(null)}
                className="p-1.5 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateMeeting} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Titre de la réunion *</label>
                <input
                  type="text"
                  required
                  value={editMeetingTitle}
                  onChange={(e) => setEditMeetingTitle(e.target.value)}
                  placeholder="Ex: Assemblée Générale des Parents, Conseil de Classe..."
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Audience Cible *</label>
                <select
                  value={editMeetingAudience}
                  onChange={(e) => setEditMeetingAudience(e.target.value as MeetingTargetAudience)}
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none focus:border-purple-600 cursor-pointer"
                >
                  <option value="all_parents">👨‍👩‍👧 Tous les Parents d&apos;Élèves de l&apos;École</option>
                  <option value="class_parents">🏫 Parents d&apos;une Classe Spécifique</option>
                  <option value="all_teachers">🧑‍🏫 Tous les Enseignants</option>
                  <option value="class_teachers">🎓 Équipe Pédagogique d&apos;une Classe</option>
                  <option value="direction_only">🛡️ Réunion de Direction (Admins &amp; Super Admin)</option>
                </select>
              </div>

              {(editMeetingAudience === "class_parents" || editMeetingAudience === "class_teachers") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy">Classe Concernée *</label>
                  <select
                    value={editMeetingClassId}
                    onChange={(e) => setEditMeetingClassId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none focus:border-purple-600 cursor-pointer"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy">Date *</label>
                  <input
                    type="date"
                    required
                    value={editMeetingDate}
                    onChange={(e) => setEditMeetingDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy">Heure Début *</label>
                  <input
                    type="time"
                    required
                    value={editMeetingStartTime}
                    onChange={(e) => setEditMeetingStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy">Heure Fin</label>
                  <input
                    type="time"
                    value={editMeetingEndTime}
                    onChange={(e) => setEditMeetingEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy">Description / Ordre du jour</label>
                <textarea
                  rows={3}
                  value={editMeetingDesc}
                  onChange={(e) => setEditMeetingDesc(e.target.value)}
                  placeholder="Points abordés, ordre du jour, instructions..."
                  className="w-full px-4 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy outline-none focus:border-purple-600 focus:bg-white resize-none"
                />
              </div>

              {/* Visibilité Replay si un replay existe déjà */}
              {editingMeeting.replayUrl && (
                <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-100 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-navy block">Visibilité du Replay Associé</span>
                    <span className="text-[11px] text-navy/60 block">
                      {editMeetingIsReplayPublic
                        ? "Public — Accessible aux invités autorisés"
                        : "Masqué — Visible uniquement par l'administration"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditMeetingIsReplayPublic(!editMeetingIsReplayPublic)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      editMeetingIsReplayPublic
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    }`}
                  >
                    {editMeetingIsReplayPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {editMeetingIsReplayPublic ? "Public" : "Masqué"}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setEditingMeeting(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingEditMeeting}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-purple-600/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {savingEditMeeting ? "Mise à jour..." : "Enregistrer les modifications ➔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
