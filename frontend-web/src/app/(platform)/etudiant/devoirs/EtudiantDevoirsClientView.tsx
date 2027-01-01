"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import {
  FileCheck,
  Clock,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileText,
  Award,
  X,
  Loader2,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Camera,
  Lightbulb,
  Edit3,
  User,
  BookOpen,
  Info,
  Calendar,
  Lock,
} from "lucide-react";
import { Profile } from "@/lib/types";
import { submitAssignmentAction, fetchStudentAssignmentsAction } from "./actions";
import CameraCaptureModal from "@/components/platform/CameraCaptureModal";
import UniversalDocumentViewerModal, { DocumentViewerItem } from "@/components/platform/UniversalDocumentViewerModal";
import AttachmentActionCard from "@/components/platform/AttachmentActionCard";
import QuizPlayerModal from "@/components/platform/QuizPlayerModal";

interface StudentAssignmentItem {
  id: string;
  subjectId: string;
  teacherId: string;
  assignmentType?: "FILE" | "QCM" | "TRUE_FALSE";
  questions?: any[] | null;
  title: string;
  description: string | null;
  dueDate: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  maxPoints: number;
  createdAt: string;
  solutionUrl?: string | null;
  solutionName?: string | null;
  solutionText?: string | null;
  solutionPublished?: boolean;
  subject: {
    id: string;
    name: string;
  };
  teacher?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  className?: string;
  mySubmission: {
    id: string;
    assignmentId: string;
    studentId: string;
    fileUrl: string;
    fileName?: string;
    fileSize?: number;
    answers?: any;
    isAutoGraded?: boolean;
    studentComment?: string | null;
    submittedAt: string;
    grade?: number | null;
    feedback?: string | null;
    gradedAt?: string | null;
    status: string;
  } | null;
}

interface EtudiantDevoirsClientViewProps {
  student: Profile;
  initialAssignments: StudentAssignmentItem[];
  hasClass: boolean;
  classSubjects?: { id: string; name: string }[];
  initialSubjectFilter?: string;
  packExhausted?: boolean;
  packEndedAt?: string | null;
}

export default function EtudiantDevoirsClientView({
  student,
  initialAssignments,
  hasClass,
  classSubjects = [],
  initialSubjectFilter = "all",
  packExhausted = false,
  packEndedAt = null,
}: EtudiantDevoirsClientViewProps) {
  const searchParams = useSearchParams();
  const urlSubject = searchParams.get("subject");
  const [assignments, setAssignments] = useState<StudentAssignmentItem[]>(initialAssignments);
  const [subjectsList, setSubjectsList] = useState<{ id: string; name: string }[]>(classSubjects);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>(urlSubject || initialSubjectFilter);
  const [activeTab, setActiveTab] = useState<"todo" | "waiting" | "graded">("todo");
  const [activeDocumentViewer, setActiveDocumentViewer] = useState<DocumentViewerItem | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Visionneuse de document universelle interactive
  const openDocumentViewer = (url: string, fileName?: string, title?: string) => {
    if (!url) return;
    setActiveDocumentViewer({
      url,
      fileName: fileName || "Document",
      title: title || fileName || "Visualisation du document",
      subtitle: `${student.firstName || ""} ${student.lastName || ""} • Espace Élève`,
    });
  };

  // Synchroniser le filtre si le paramètre d'URL change
  useEffect(() => {
    if (urlSubject) {
      setSelectedSubjectFilter(urlSubject);
    } else if (initialSubjectFilter) {
      setSelectedSubjectFilter(initialSubjectFilter);
    }
  }, [urlSubject, initialSubjectFilter]);

  // Extraire les matières pour les filtres
  const displaySubjects =
    subjectsList.length > 0
      ? subjectsList
      : classSubjects.length > 0
      ? classSubjects
      : Array.from(
          new Map(
            assignments
              .filter((a) => a.subject)
              .map((a) => [a.subjectId, { id: a.subjectId, name: a.subject?.name || "Matière" }])
          ).values()
        );

  const activeSubjectObj = displaySubjects.find((s) => s.id === selectedSubjectFilter);

  // Revalidation des devoirs au retour en ligne
  useEffect(() => {
    let hiddenSince = 0;

    const reloadAssignments = () => {
      fetchStudentAssignmentsAction().then((res) => {
        if (res.success && res.data) {
          setAssignments(res.data as any);
        }
      });
    };

    const handleOnline = reloadAssignments;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - hiddenSince > 120000) {
          reloadAssignments();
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

  // Modale de dépôt de devoir
  const [submittingAssignment, setSubmittingAssignment] = useState<StudentAssignmentItem | null>(null);
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [studentComment, setStudentComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitSuccessToast, setSubmitSuccessToast] = useState<string | null>(null);

  // Modale de consultation du corrigé
  const [viewingSolutionAssignment, setViewingSolutionAssignment] = useState<StudentAssignmentItem | null>(null);
  // Modale de QCM / Vrai-Faux auto-corrigé
  const [activeQuizAssignment, setActiveQuizAssignment] = useState<StudentAssignmentItem | null>(null);

  // Pré-remplir le commentaire existant si modification
  useEffect(() => {
    if (submittingAssignment) {
      setStudentComment(submittingAssignment.mySubmission?.studentComment || "");
      setSubmissionFile(null);
    }
  }, [submittingAssignment]);

  // 1. Devoirs à faire (Non encore rendus)
  const toDoAssignments = assignments
    .filter((a) => selectedSubjectFilter === "all" || a.subjectId === selectedSubjectFilter)
    .filter((a) => !a.mySubmission || (!a.mySubmission.fileUrl && !a.mySubmission.isAutoGraded && a.mySubmission.grade == null));

  // 2. Devoirs en attente de correction (Rendus par l'élève, non notés)
  const waitingAssignments = assignments
    .filter((a) => selectedSubjectFilter === "all" || a.subjectId === selectedSubjectFilter)
    .filter(
      (a) =>
        !!a.mySubmission?.fileUrl &&
        (a.mySubmission.grade === null || a.mySubmission.grade === undefined)
    );

  // 3. Devoirs corrigés & notés (Évalués avec note et retour enseignant, incl. QCM auto-corrigés)
  const gradedAssignments = assignments
    .filter((a) => selectedSubjectFilter === "all" || a.subjectId === selectedSubjectFilter)
    .filter(
      (a) =>
        !!a.mySubmission &&
        a.mySubmission.grade !== null &&
        a.mySubmission.grade !== undefined
    );

  // Dépôt de devoir par l'élève
  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAssignment) return;
    if (!submissionFile && !submittingAssignment.mySubmission?.fileUrl) {
      alert("Veuillez choisir un fichier ou prendre une photo de votre copie avant de valider.");
      return;
    }
    setUploading(true);

    try {
      let fileUrl = submittingAssignment.mySubmission?.fileUrl || "";
      let fileName = submittingAssignment.mySubmission?.fileName || "Copie d'élève";
      let fileSize = submittingAssignment.mySubmission?.fileSize || 0;

      // 1. Upload du fichier via l'API si nouveau fichier fourni
      if (submissionFile) {
        const formData = new FormData();
        formData.append("file", submissionFile);
        formData.append("folder", "submissions");
        formData.append("assignmentId", submittingAssignment.id);

        const uploadRes = await fetch("/api/assignments/upload", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadData.success) {
          alert(uploadData.error || "Erreur lors du téléversement de votre fichier.");
          setUploading(false);
          return;
        }

        fileUrl = uploadData.fileUrl;
        fileName = uploadData.fileName;
        fileSize = uploadData.fileSize;
      }

      // 2. Enregistrement de la soumission en base
      const res = await submitAssignmentAction({
        assignmentId: submittingAssignment.id,
        fileUrl,
        fileName,
        fileSize,
        studentComment: studentComment.trim() || undefined,
      });

      if (res.success) {
        // Mettre à jour l'état local immédiatement
        setAssignments((prev) =>
          prev.map((a) => {
            if (a.id === submittingAssignment.id) {
              return {
                ...a,
                mySubmission: {
                  id: `temp-${Date.now()}`,
                  assignmentId: a.id,
                  studentId: student.id,
                  fileUrl: fileUrl,
                  fileName: fileName,
                  fileSize: fileSize,
                  studentComment: studentComment.trim() || null,
                  submittedAt: new Date().toISOString(),
                  grade: null,
                  feedback: null,
                  gradedAt: null,
                  status: "submitted",
                },
              };
            }
            return a;
          })
        );

        setSubmittingAssignment(null);
        setSubmissionFile(null);
        setStudentComment("");
        setSubmitSuccessToast("🎉 Copie transmise avec succès ! Votre devoir est maintenant dans l'onglet « En attente de correction ».");
        setActiveTab("waiting");
        setTimeout(() => setSubmitSuccessToast(null), 6000);
      } else {
        alert(res.error || "Erreur lors de la remise de votre devoir.");
      }
    } catch (err: any) {
      console.error("Submission error:", err);
      alert(err?.message || "Erreur lors de la transmission de la copie.");
    } finally {
      setUploading(false);
    }
  };

  const displayedList =
    activeTab === "todo"
      ? toDoAssignments
      : activeTab === "waiting"
      ? waitingAssignments
      : gradedAssignments;

  return (
    <div className="space-y-7">
      {/* Toast de succès avec animation */}
      {submitSuccessToast && (
        <div className="bg-emerald-600 text-white px-5 py-3.5 rounded-2xl shadow-lg border border-emerald-500/50 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{submitSuccessToast}</span>
          </div>
          <button
            onClick={() => setSubmitSuccessToast(null)}
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Cartouche Propre & Solide */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange/15 text-orange-dark text-xs font-black uppercase tracking-wider mb-2 border border-orange/30">
              <FileCheck className="w-3.5 h-3.5 text-orange" />
              <span>Espace Scolaire &amp; Devoirs</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
              {activeSubjectObj ? `Devoirs & Exercices : ${activeSubjectObj.name}` : "Mes Devoirs & Évaluations"}
            </h1>
            <p className="text-sm text-navy/70 font-medium mt-1.5 max-w-2xl leading-relaxed">
              {activeSubjectObj
                ? `Consultez les devoirs à rendre, déposez vos copies et accédez aux corrigés officiels en ${activeSubjectObj.name}.`
                : "Consultez vos devoirs à faire, téléchargez les sujets, déposez vos copies et consultez les corrections notées."}
            </p>
          </div>
        </div>

        {/* Tabs Switcher : 3 Onglets Pédagogiques Clairs (Parfaitement intégrés et réactifs) */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-navy/10 shadow-2xs w-fit max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("todo")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "todo"
                ? "bg-navy text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>📝 Devoirs à faire</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                activeTab === "todo"
                  ? "bg-white/20 text-white"
                  : toDoAssignments.length > 0
                  ? "bg-orange/20 text-orange-dark"
                  : "bg-navy/10 text-navy/60"
              }`}
            >
              {toDoAssignments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("waiting")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "waiting"
                ? "bg-navy text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>⏳ En attente de correction</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                activeTab === "waiting"
                  ? "bg-white/20 text-white"
                  : waitingAssignments.length > 0
                  ? "bg-sky-100 text-sky-800"
                  : "bg-navy/10 text-navy/60"
              }`}
            >
              {waitingAssignments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("graded")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "graded"
                ? "bg-navy text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>🏆 Corrigés &amp; Notés</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                activeTab === "graded"
                  ? "bg-white/20 text-white"
                  : gradedAssignments.length > 0
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-navy/10 text-navy/60"
              }`}
            >
              {gradedAssignments.length}
            </span>
          </button>
        </div>
      </div>

      {/* Bannière de focus matière si filtrée */}
      {activeSubjectObj && (
        <div className="bg-blue-50/70 border-2 border-orange/30 rounded-2xl p-4 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange/20 text-orange flex items-center justify-center font-black">
              <FileCheck className="w-5 h-5 text-orange" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase text-orange tracking-wider">
                Matière Sélectionnée
              </div>
              <div className="text-base font-black text-navy">{activeSubjectObj.name}</div>
            </div>
          </div>
          <button
            onClick={() => setSelectedSubjectFilter("all")}
            className="text-xs font-bold text-navy/70 hover:text-navy bg-white px-3.5 py-2 rounded-xl border border-navy/10 hover:border-navy/20 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <X className="w-3.5 h-3.5" />
            <span>Voir toutes les matières</span>
          </button>
        </div>
      )}

      {/* Sélecteur de matière moderne (Menu déroulant + chips matières actives) */}
      {displaySubjects.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-navy/10 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-navy">
              <div className="w-8 h-8 rounded-xl bg-orange/15 text-orange flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-navy">
                  Filtrer par matière
                </div>
                <div className="text-[11px] text-navy/50 font-medium">
                  Sélectionnez une matière pour afficher ses devoirs
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:max-w-xs">
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="w-full bg-slate-50 hover:bg-slate-100 focus:bg-white text-navy font-bold text-xs px-3.5 py-2.5 rounded-xl border border-navy/15 focus:border-orange focus:ring-2 focus:ring-orange/20 outline-none cursor-pointer transition-all shadow-2xs"
              >
                <option value="all">✨ Toutes les matières ({assignments.length} devoirs)</option>
                {displaySubjects.map((sub) => {
                  const count = assignments.filter((a) => a.subjectId === sub.id).length;
                  return (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({count} devoir{count > 1 ? "s" : ""})
                    </option>
                  );
                })}
              </select>

              {selectedSubjectFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedSubjectFilter("all")}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-navy/70 hover:text-navy rounded-xl text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1 transition-all"
                  title="Réinitialiser le filtre"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Effacer</span>
                </button>
              )}
            </div>
          </div>

          {/* Raccourcis rapides : uniquement pour les matières ayant des devoirs */}
          <div className="pt-2.5 border-t border-navy/5 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-black uppercase text-navy/40 mr-1">Accès direct :</span>
            <button
              onClick={() => setSelectedSubjectFilter("all")}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedSubjectFilter === "all"
                  ? "bg-navy text-white shadow-xs"
                  : "bg-slate-100 text-navy/70 hover:bg-slate-200"
              }`}
            >
              Toutes ({assignments.length})
            </button>
            {displaySubjects
              .filter((sub) => assignments.some((a) => a.subjectId === sub.id))
              .map((sub) => {
                const count = assignments.filter((a) => a.subjectId === sub.id).length;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSubjectFilter(sub.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      selectedSubjectFilter === sub.id
                        ? "bg-orange text-white shadow-xs"
                        : "bg-slate-100 text-navy/70 hover:bg-orange/15 hover:text-orange-dark"
                    }`}
                  >
                    {sub.name} ({count})
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Main Content */}
      {!hasClass ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-navy">Non inscrit dans une classe</h3>
          <p className="text-xs text-navy/60 max-w-md mx-auto">
            Vous n&apos;êtes pas encore assigné à un groupe de cours. L&apos;administration scolaire doit d&apos;abord vous inscrire dans votre classe.
          </p>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-4">
          <div
            className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto ${
              activeTab === "todo"
                ? "bg-orange/10 text-orange"
                : activeTab === "waiting"
                ? "bg-sky-50 text-sky-600"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            {activeTab === "todo" ? (
              <FileCheck className="w-8 h-8" />
            ) : activeTab === "waiting" ? (
              <Clock className="w-8 h-8" />
            ) : (
              <Award className="w-8 h-8" />
            )}
          </div>
          <h3 className="text-xl font-bold text-navy">
            {activeSubjectObj
              ? activeTab === "todo"
                ? `Aucun devoir à faire en ${activeSubjectObj.name}`
                : activeTab === "waiting"
                ? `Aucun devoir en attente en ${activeSubjectObj.name}`
                : `Aucun devoir noté en ${activeSubjectObj.name}`
              : activeTab === "todo"
              ? "Bravo ! Aucun devoir à faire"
              : activeTab === "waiting"
              ? "Aucun devoir en attente de correction"
              : "Aucun devoir noté pour le moment"}
          </h3>
          <p className="text-sm text-navy/60 max-w-md mx-auto">
            {activeTab === "todo"
              ? activeSubjectObj
                ? `Vous n'avez aucun devoir en attente de réalisation en ${activeSubjectObj.name}.`
                : "Vous êtes parfaitement à jour dans l'ensemble de vos matières. Consultez vos copies remises dans l'onglet « En attente de correction »."
              : activeTab === "waiting"
              ? "Vous n'avez aucune copie en cours d'évaluation par vos enseignants."
              : "Vos notes, appréciations et corrigés officiels s'afficheront ici dès que vos professeurs auront évalué vos copies."}
          </p>
          {selectedSubjectFilter !== "all" && (
            <button
              onClick={() => setSelectedSubjectFilter("all")}
              className="bg-navy text-white text-xs font-bold px-6 py-3 rounded-2xl hover:bg-navy/90 cursor-pointer shadow-md transition-all"
            >
              Afficher toutes les matières ({assignments.length} devoirs)
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedList.map((assign) => {
            const dueDateObj = new Date(assign.dueDate);
            const isPassed = dueDateObj.getTime() < Date.now();
            const mySub = assign.mySubmission;
            const isSubmitted = !!mySub && !!mySub.fileUrl;
            const isGraded = mySub?.grade !== null && mySub?.grade !== undefined;
            const isLockedAfterPackEnd =
              packExhausted &&
              !isSubmitted &&
              !isGraded &&
              Boolean(
                packEndedAt &&
                  assign.createdAt &&
                  new Date(assign.createdAt).getTime() > new Date(packEndedAt).getTime()
              );

            return (
              <div
                key={assign.id}
                className={`rounded-3xl p-6 border shadow-sm transition-all flex flex-col justify-between space-y-5 ${
                  isLockedAfterPackEnd
                    ? "bg-slate-50/90 border-amber-200 opacity-90"
                    : "bg-white border-navy/10 hover:shadow-md"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-black uppercase text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/50">
                      {assign.subject?.name || "Matière"}
                    </span>

                    {/* Badge de statut pédagogique */}
                    {isGraded ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black">
                        <Award className="w-3.5 h-3.5" />
                        {mySub.grade} / {assign.maxPoints || 20}
                      </span>
                    ) : isSubmitted ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 bg-sky-50 px-2.5 py-0.5 rounded-full">
                        <Clock className="w-3 h-3 text-sky-600" />
                        En attente de correction
                      </span>
                    ) : isPassed ? (
                      <span className="text-[11px] font-bold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">
                        Date limite dépassée
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-orange bg-orange/10 px-2.5 py-0.5 rounded-full">
                        À faire
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 mb-2">
                    {assign.teacher && (
                      <div className="flex items-center gap-1.5 text-xs text-navy/60 font-semibold">
                        <User className="w-3.5 h-3.5 text-orange shrink-0" />
                        <span>Professeur : <strong>{assign.teacher.firstName || ""} {assign.teacher.lastName || ""}</strong></span>
                      </div>
                    )}
                    <h3 className="font-black text-navy text-lg leading-snug">
                      {assign.title}
                    </h3>
                  </div>

                  {/* Consignes & Instructions de travail */}
                  {assign.description ? (
                    <div className="p-3.5 bg-blue-vlight/40 border border-navy/10 rounded-2xl space-y-1 my-3">
                      <div className="text-[10px] font-black uppercase tracking-wider text-teal-dark flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-turquoise" />
                        Consignes &amp; Instructions :
                      </div>
                      <p className="text-xs text-navy font-medium leading-relaxed whitespace-pre-line">
                        {assign.description}
                      </p>
                    </div>
                  ) : !assign.attachmentUrl ? (
                    <div className="p-3 bg-slate-50 border border-navy/5 rounded-2xl text-[11px] text-navy/60 italic flex items-center gap-2 my-2.5">
                      <Info className="w-3.5 h-3.5 text-navy/40 shrink-0" />
                      <span>Consignes orales données en direct. Déposez votre copie ci-dessous.</span>
                    </div>
                  ) : null}

                  {/* Date limite & Barème */}
                  <div className="space-y-2.5 text-xs pt-3 border-t border-navy/5">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-navy/70">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-orange shrink-0" />
                        <span>
                          Date limite :{" "}
                          <strong className={isPassed ? "text-red-500" : "text-navy"}>
                            {dueDateObj.toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </strong>
                        </span>
                      </div>

                      <span className="text-[11px] font-bold text-navy/50 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        Barème : /{assign.maxPoints || 20}
                      </span>
                    </div>

                    {assign.attachmentUrl && (
                      <AttachmentActionCard
                        url={assign.attachmentUrl}
                        fileName={assign.attachmentName || "Sujet_du_devoir"}
                        label="Sujet &amp; Énoncé officiel"
                        onView={openDocumentViewer}
                      />
                    )}
                  </div>

                  {/* Retour & Mode de correction (Auto QCM vs Manuelle Prof) */}
                  {isGraded && mySub.feedback && (() => {
                    const isAuto = String(mySub.feedback).toLowerCase().includes("correction automatique");
                    return (
                      <div
                        className={`mt-4 p-3 rounded-2xl space-y-1 border ${
                          isAuto
                            ? "bg-indigo-50/70 border-indigo-200/80"
                            : "bg-teal-50/60 border-turquoise/20"
                        }`}
                      >
                        <div
                          className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                            isAuto ? "text-indigo-700" : "text-teal-dark"
                          }`}
                        >
                          <MessageSquare className="w-3 h-3" />
                          {isAuto
                            ? "🤖 Correction automatique (QCM) :"
                            : "👨‍🏫 Corrigé par l'enseignant :"}
                        </div>
                        <p className="text-xs text-navy font-medium italic">
                          « {mySub.feedback} »
                        </p>
                      </div>
                    );
                  })()}

                  {/* Fichier rendu par l'élève */}
                  {isSubmitted && (
                    <div className="mt-3">
                      <AttachmentActionCard
                        url={mySub.fileUrl}
                        fileName={mySub.fileName || "Ma copie déposée"}
                        label="Ma copie déposée"
                        onView={openDocumentViewer}
                        compact={true}
                      />
                    </div>
                  )}
                </div>

                {/* Boutons d'actions */}
                <div className="pt-4 border-t border-navy/5 space-y-2">
                  {isLockedAfterPackEnd ? (
                    <a
                      href="/etudiant/catalogue"
                      className="w-full font-bold text-xs py-3 px-3 rounded-2xl transition-all flex items-center justify-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-center"
                    >
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>Renouvelez votre offre dans le Catalogue</span>
                    </a>
                  ) : assign.assignmentType === "QCM" || assign.assignmentType === "TRUE_FALSE" ? (
                    <button
                      type="button"
                      onClick={() => setActiveQuizAssignment(assign)}
                      className={`w-full font-bold text-xs py-3 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                        isGraded
                          ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : "bg-turquoise hover:bg-teal-dark text-white"
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {isGraded
                          ? `Voir ma correction (${mySub.grade}/${assign.maxPoints || 20})`
                          : assign.assignmentType === "TRUE_FALSE"
                          ? "Répondre au Vrai / Faux ➔"
                          : "Répondre au QCM ➔"}
                      </span>
                    </button>
                  ) : !isGraded ? (
                    <button
                      onClick={() => setSubmittingAssignment(assign)}
                      className={`w-full font-bold text-xs py-3 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                        isSubmitted
                          ? "bg-blue-vlight hover:bg-turquoise/10 text-navy hover:text-teal-dark border border-navy/10"
                          : "bg-orange hover:bg-orange/90 text-white shadow-orange/20"
                      }`}
                    >
                      {isSubmitted ? (
                        <>
                          <Edit3 className="w-4 h-4 text-turquoise" />
                          <span>Modifier ma copie</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4" />
                          <span>Déposer mon travail ➔</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="text-center text-xs font-bold text-emerald-700 bg-emerald-50 py-2.5 rounded-xl border border-emerald-200/60">
                      ✓ Évaluation terminée ({mySub.grade}/{assign.maxPoints || 20})
                    </div>
                  )}

                  {/* Statut du Corrigé Officiel */}
                  {assign.solutionPublished && (assign.solutionUrl || assign.solutionText) ? (
                    <button
                      onClick={() => setViewingSolutionAssignment(assign)}
                      className="w-full bg-gradient-to-r from-amber-500/10 to-orange/10 hover:from-amber-500/20 hover:to-orange/20 text-orange-dark border border-amber-300/40 font-black text-xs py-2.5 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs hover:shadow-xs"
                    >
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <span>Consulter le Corrigé Officiel ➔</span>
                    </button>
                  ) : (
                    <div className="w-full bg-slate-50/90 text-navy/50 border border-dashed border-navy/15 text-xs font-semibold py-2.5 px-3 rounded-2xl flex items-center justify-center gap-2 select-none">
                      <Lock className="w-3.5 h-3.5 text-navy/35 shrink-0" />
                      <span>Corrigé officiel non disponible</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODALE : Déposer ou modifier une copie (React Portal vers document.body) */}
      {mounted && submittingAssignment && createPortal(
        <div className={`fixed inset-0 md:left-72 z-[999999] bg-navy/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto ${cameraOpen ? "hidden" : ""}`}>
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/10 space-y-6 animate-in fade-in zoom-in-95 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  {submittingAssignment.subject?.name}
                </span>
                <h3 className="text-xl font-black text-navy">
                  {submittingAssignment.mySubmission ? "Modifier ma copie déposée" : "Rendre mon Devoir"}
                </h3>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setSubmittingAssignment(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer hover:bg-navy/5 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Bannière active lors de l'envoi */}
            {uploading && (
              <div className="bg-gradient-to-r from-orange/15 via-amber-50 to-orange/15 border-2 border-orange/40 rounded-2xl p-4 flex items-center gap-3.5 animate-pulse shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-orange text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange/30">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
                <div>
                  <div className="text-xs font-black text-navy uppercase tracking-wider">
                    Envoi de votre copie en cours...
                  </div>
                  <div className="text-[11px] text-navy/70 mt-0.5 leading-snug">
                    Transmission sécurisée vers votre enseignant. Veuillez patienter un instant...
                  </div>
                </div>
              </div>
            )}

            <div className="bg-slate-50 p-4 rounded-2xl border border-navy/10 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-black text-navy text-base">{submittingAssignment.title}</div>
                  {submittingAssignment.teacher && (
                    <div className="text-xs text-navy/60 font-semibold mt-0.5">
                      Professeur : {submittingAssignment.teacher.firstName || ""} {submittingAssignment.teacher.lastName || ""}
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-bold text-navy/60 bg-white px-2.5 py-1 rounded-xl border border-navy/10 shrink-0">
                  Noté sur {submittingAssignment.maxPoints || 20} pts
                </span>
              </div>

              {submittingAssignment.description && (
                <div className="pt-2 border-t border-navy/5 text-xs text-navy/80 leading-relaxed whitespace-pre-line bg-white/70 p-3 rounded-xl border border-navy/5">
                  <div className="text-[10px] font-black uppercase text-teal-dark mb-1">Consignes du professeur :</div>
                  {submittingAssignment.description}
                </div>
              )}

              {submittingAssignment.attachmentUrl && (
                <div className="pt-1">
                  <AttachmentActionCard
                    url={submittingAssignment.attachmentUrl}
                    fileName={submittingAssignment.attachmentName || "Sujet_du_devoir"}
                    label="Consulter l'énoncé officiel"
                    onView={openDocumentViewer}
                    compact={true}
                  />
                </div>
              )}
            </div>

            <form onSubmit={handleSubmitWork} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Votre document ou copie (.pdf, .docx, photo)
                </label>

                {submissionFile ? (
                  <div className="bg-teal-50 border border-turquoise/30 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-teal-dark shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-bold text-navy truncate">{submissionFile.name}</div>
                        <div className="text-[10px] text-navy/50">{(submissionFile.size / 1024).toFixed(1)} Ko</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setSubmissionFile(null)}
                      className="text-navy/40 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Supprimer / Changer de photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {submittingAssignment.mySubmission && (
                      <div className="p-2.5 bg-slate-50 border border-navy/10 rounded-xl text-xs text-navy/70 flex items-center justify-between">
                        <span className="truncate text-[11px] font-medium">
                          Copie actuelle déjà enregistrée
                        </span>
                        <span className="text-[10px] font-bold text-turquoise shrink-0">
                          Sélectionnez un nouveau fichier pour remplacer
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className={`border-2 border-dashed border-navy/15 hover:border-turquoise bg-slate-50 hover:bg-white rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 text-center transition-all ${uploading ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
                        <UploadCloud className="w-5 h-5 text-turquoise" />
                        <span className="text-xs font-bold text-navy">Choisir un fichier</span>
                        <span className="text-[10px] text-navy/40">PDF, Word, Image</span>
                        <input
                          type="file"
                          disabled={uploading}
                          accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                          onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => setCameraOpen(true)}
                        className="border-2 border-dashed border-orange/30 hover:border-orange bg-blue-50/60 hover:bg-blue-100/60 rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 text-center transition-all text-orange disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                      >
                        <Camera className="w-5 h-5 text-orange" />
                        <span className="text-xs font-bold">Prendre une photo 📸</span>
                        <span className="text-[10px] text-orange/70">Caméra / Smartphone</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Remarque ou message pour le professeur (Optionnel)
                </label>
                <textarea
                  rows={3}
                  disabled={uploading}
                  placeholder="Ex: Bonjour Monsieur, voici mon travail. J'ai eu une question sur l'exercice 3..."
                  value={studentComment}
                  onChange={(e) => setStudentComment(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-navy/15 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:ring-2 focus:ring-turquoise/20 outline-none resize-none shadow-2xs disabled:bg-slate-50 disabled:text-navy/50"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-navy/10">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setSubmittingAssignment(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={uploading || (!submissionFile && !submittingAssignment.mySubmission?.fileUrl)}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Envoi en cours...</span>
                    </>
                  ) : (
                    <span>Transmettre mon devoir ➔</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODALE CAMERA SCANNER */}
      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => setSubmissionFile(file)}
        title="Prendre une photo de votre copie"
      />

      {/* MODALE : VISUALISER LE CORRIGÉ DU PROFESSEUR (React Portal vers document.body) */}
      {mounted && viewingSolutionAssignment && createPortal(
        <div className="fixed inset-0 md:left-72 z-[999999] bg-navy/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-navy/10 space-y-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 my-auto">
            <div className="flex items-start justify-between pb-4 border-b border-navy/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider">
                    {viewingSolutionAssignment.subject?.name} • Corrigé Officiel
                  </span>
                  <h3 className="text-lg font-black text-navy leading-tight">
                    {viewingSolutionAssignment.title}
                  </h3>
                  <div className="text-xs text-navy/50 mt-0.5">
                    Par {viewingSolutionAssignment.teacher?.firstName} {viewingSolutionAssignment.teacher?.lastName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingSolutionAssignment(null)}
                className="text-navy/40 hover:text-navy p-1.5 rounded-xl cursor-pointer hover:bg-navy/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Explications écrites du professeur */}
            {viewingSolutionAssignment.solutionText && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase text-navy/60">
                  Notes &amp; Démarche de résolution
                </label>
                <div className="bg-amber-50/40 border border-amber-200/50 rounded-2xl p-4 text-xs text-navy/80 whitespace-pre-line leading-relaxed font-medium">
                  {viewingSolutionAssignment.solutionText}
                </div>
              </div>
            )}

            {/* Fichier joint ou Photo du corrigé */}
            {viewingSolutionAssignment.solutionUrl && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase text-navy/60">
                  Document ou Photo du Corrigé
                </label>
                <AttachmentActionCard
                  url={viewingSolutionAssignment.solutionUrl}
                  fileName={viewingSolutionAssignment.solutionName || "Corrige_officiel"}
                  label={`${viewingSolutionAssignment.title} • Corrigé Officiel`}
                  onView={openDocumentViewer}
                />
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingSolutionAssignment(null)}
                className="bg-navy text-white text-xs font-bold px-6 py-2.5 rounded-xl cursor-pointer hover:bg-navy/90"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 🖼️ Visionneuse de document universelle in-app (PDF, Images, Vidéos, Documents) */}
      <UniversalDocumentViewerModal
        document={activeDocumentViewer}
        onClose={() => setActiveDocumentViewer(null)}
      />

      {/* 📝 Lecteur & Correction Automatique QCM / Vrai-Faux */}
      {activeQuizAssignment && (
        <QuizPlayerModal
          assignment={activeQuizAssignment}
          onClose={() => setActiveQuizAssignment(null)}
          onSubmit={async (answers) => {
            const res = await submitAssignmentAction({
              assignmentId: activeQuizAssignment.id,
              answers,
            });
            if (res.success && res.submission) {
              setAssignments((prev) =>
                prev.map((a) =>
                  a.id === activeQuizAssignment.id
                    ? { ...a, mySubmission: res.submission }
                    : a
                )
              );
              setActiveTab("graded");
            }
            return res;
          }}
        />
      )}
    </div>
  );
}
