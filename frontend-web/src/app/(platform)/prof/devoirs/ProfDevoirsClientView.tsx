"use client";

import { useState, useEffect } from "react";
import {
  FileCheck,
  Plus,
  Calendar,
  Clock,
  BookOpen,
  Users,
  CheckCircle2,
  AlertCircle,
  Download,
  Trash2,
  X,
  UploadCloud,
  FileText,
  Sparkles,
  Award,
  ChevronRight,
  Loader2,
  ExternalLink,
  Eye,
  Camera,
  Lightbulb,
  Check,
  Search,
  GraduationCap,
  Filter,
  RotateCcw,
  Edit3,
  User,
} from "lucide-react";
import { Assignment, Profile, SubjectItem } from "@/lib/types";
import {
  createAssignmentAction,
  updateAssignmentAction,
  deleteAssignmentAction,
  fetchAssignmentSubmissionsAction,
  gradeSubmissionAction,
  fetchTeacherAssignmentsAction,
  saveAssignmentSolutionAction,
} from "./actions";
import CameraCaptureModal from "@/components/platform/CameraCaptureModal";
import UniversalDocumentViewerModal, { DocumentViewerItem } from "@/components/platform/UniversalDocumentViewerModal";
import AttachmentActionCard from "@/components/platform/AttachmentActionCard";
import QuizQuestionsEditor, { QuizQuestionDraft, createEmptyQuestion } from "@/components/platform/QuizQuestionsEditor";

interface ProfDevoirsClientViewProps {
  teacher: Profile;
  assignedSubjects: SubjectItem[];
  initialAssignments: Assignment[];
  allClasses?: { id: string; name: string; levelCode?: string | null }[];
  allTeachers?: { id: string; firstName: string | null; lastName: string | null; email?: string }[];
}

export default function ProfDevoirsClientView({
  teacher,
  assignedSubjects,
  initialAssignments,
  allClasses = [],
  allTeachers = [],
}: ProfDevoirsClientViewProps) {
  const isSupervisionOnly =
    teacher.role === "ADMIN" ||
    teacher.role === "VIE_SCOLAIRE" ||
    teacher.role === "DIRECTION" ||
    teacher.role === "SUPER_ADMIN";
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const [activeDocumentViewer, setActiveDocumentViewer] = useState<DocumentViewerItem | null>(null);

  const openDocumentViewer = (url: string, fileName?: string, title?: string) => {
    if (!url) return;
    setActiveDocumentViewer({
      url,
      fileName: fileName || "Document",
      title: title || fileName || "Visualisation du document",
      subtitle: `${teacher.firstName || ""} ${teacher.lastName || ""} • Espace Enseignant`,
    });
  };

  // Revalidation des devoirs
  useEffect(() => {
    let hiddenSince = 0;

    const reloadAssignments = () => {
      fetchTeacherAssignmentsAction().then((res) => {
        if (res.success && res.data) setAssignments(res.data);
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

  // Extraire les classes uniques
  const distinctClasses =
    allClasses.length > 0
      ? allClasses
      : Array.from(
          new Map(
            assignedSubjects
              .filter((s) => s.classGroupId && s.className)
              .map((s) => [s.classGroupId, { id: s.classGroupId, name: s.className }])
          ).values()
        );

  // Modale de création
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedModalClassId, setSelectedModalClassId] = useState(
    distinctClasses.length > 0 ? distinctClasses[0].id : ""
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    assignedSubjects.length > 0 ? assignedSubjects[0].id : ""
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    allTeachers.length > 0 ? allTeachers[0].id : teacher.id
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 16);
  });
  const [maxPoints, setMaxPoints] = useState(20);
  const [assignmentType, setAssignmentType] = useState<"FILE" | "QCM" | "TRUE_FALSE">("FILE");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionDraft[]>([]);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  // Modale d'Édition / Modification de devoir
  const [editModalAssignment, setEditModalAssignment] = useState<Assignment | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editMaxPoints, setEditMaxPoints] = useState(20);
  const [editSelectedClassId, setEditSelectedClassId] = useState("");
  const [editSelectedSubjectId, setEditSelectedSubjectId] = useState("");
  const [editSelectedTeacherId, setEditSelectedTeacherId] = useState("");
  const [editAttachmentFile, setEditAttachmentFile] = useState<File | null>(null);
  const [editRemoveAttachment, setEditRemoveAttachment] = useState(false);
  const [editCameraOpen, setEditCameraOpen] = useState(false);
  const [editUploadingAttachment, setEditUploadingAttachment] = useState(false);

  // Modale Corrigé & Solution
  const [solutionModalAssignment, setSolutionModalAssignment] = useState<Assignment | null>(null);
  const [solutionFile, setSolutionFile] = useState<File | null>(null);
  const [solutionText, setSolutionText] = useState("");
  const [solutionPublished, setSolutionPublished] = useState(false);
  const [solutionCameraOpen, setSolutionCameraOpen] = useState(false);
  const [savingSolution, setSavingSolution] = useState(false);

  // Panneau / Modale de notation et corrections
  const [gradingAssignment, setGradingAssignment] = useState<Assignment | null>(null);
  const [gradingLoading, setGradingLoading] = useState(false);
  const [gradingStudents, setGradingStudents] = useState<any[]>([]);
  const [gradingSubmissions, setGradingSubmissions] = useState<any[]>([]);
  const [savingGrades, setSavingGrades] = useState<Record<string, boolean>>({});
  const [editingGradeStudentIds, setEditingGradeStudentIds] = useState<Record<string, boolean>>({});
  const [gradeInputs, setGradeInputs] = useState<Record<string, { grade: string; feedback: string }>>({});
  const [saveSuccessToast, setSaveSuccessToast] = useState<string | null>(null);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<string | null>(null);

  // Filtres principaux (brouillon en cascade → validation via bouton « Appliquer »)
  const [selectedClassFilter, setSelectedClassFilter] = useState("all");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("all");
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    classId: "all",
    subject: "all",
    teacherId: "all",
    search: "",
  });
  const [activeStatusTab, setActiveStatusTab] = useState<"all" | "to-grade" | "graded" | "pending">("all");
  const [modalStudentFilter, setModalStudentFilter] = useState<"all" | "to-grade" | "graded" | "not-submitted">("all");

  const hasActiveFilters =
    selectedClassFilter !== "all" ||
    selectedSubjectFilter !== "all" ||
    selectedTeacherFilter !== "all" ||
    searchQuery.trim() !== "" ||
    appliedFilters.classId !== "all" ||
    appliedFilters.subject !== "all" ||
    appliedFilters.teacherId !== "all" ||
    appliedFilters.search.trim() !== "";

  const hasPendingFilterChanges =
    selectedClassFilter !== appliedFilters.classId ||
    selectedSubjectFilter !== appliedFilters.subject ||
    selectedTeacherFilter !== appliedFilters.teacherId ||
    searchQuery !== appliedFilters.search;

  const handleApplyFilters = () => {
    setAppliedFilters({
      classId: selectedClassFilter,
      subject: selectedSubjectFilter,
      teacherId: selectedTeacherFilter,
      search: searchQuery,
    });
  };

  const resetAllFilters = () => {
    setSelectedClassFilter("all");
    setSelectedSubjectFilter("all");
    setSelectedTeacherFilter("all");
    setSearchQuery("");
    setAppliedFilters({
      classId: "all",
      subject: "all",
      teacherId: "all",
      search: "",
    });
  };

  // Helper de correspondance d'un devoir avec une classe donnée
  const assignmentMatchesClass = (a: Assignment, classId: string) => {
    if (classId === "all") return true;
    const clsObj = allClasses.find((c) => c.id === classId);
    const sub = assignedSubjects.find((s) => s.id === a.subjectId);
    if (sub?.classGroupId === classId) return true;
    if (clsObj?.levelCode && (sub as any)?.levelCode === clsObj.levelCode) return true;
    if (
      clsObj &&
      a.className &&
      a.className.trim().toLowerCase() === clsObj.name.trim().toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  // Matières disponibles pour le filtre selon la classe sélectionnée (cascade stricte)
  const distinctSubjectNames = Array.from(
    new Set(assignedSubjects.map((s) => s.name.trim()))
  ).sort((a, b) => a.localeCompare(b, "fr"));

  const selectedFilterClassObj = allClasses.find((c) => c.id === selectedClassFilter);
  const assignmentSubjectIdsInSelectedClass = new Set(
    selectedClassFilter === "all"
      ? []
      : assignments
          .filter((a) => assignmentMatchesClass(a, selectedClassFilter))
          .map((a) => a.subjectId)
  );

  const availableSubjectsInSelectedClass =
    selectedClassFilter === "all"
      ? []
      : assignedSubjects.filter(
          (s) =>
            s.classGroupId === selectedClassFilter ||
            assignmentSubjectIdsInSelectedClass.has(s.id) ||
            (selectedFilterClassObj?.levelCode &&
              (s as any).levelCode &&
              (s as any).levelCode === selectedFilterClassObj.levelCode)
        );

  // Enseignants disponibles selon la classe et la matière sélectionnées (cascade stricte)
  const matchingTeacherIds = new Set(
    assignments
      .filter((a) => {
        if (!assignmentMatchesClass(a, selectedClassFilter)) return false;
        if (selectedSubjectFilter !== "all") {
          if (selectedClassFilter === "all") {
            const subName =
              a.subject?.name || assignedSubjects.find((s) => s.id === a.subjectId)?.name;
            if (subName !== selectedSubjectFilter) return false;
          } else if (a.subjectId !== selectedSubjectFilter) {
            return false;
          }
        }
        return true;
      })
      .map((a) => a.teacherId || a.teacher?.id)
      .filter(Boolean) as string[]
  );

  const availableTeachersForFilter =
    selectedClassFilter === "all" && selectedSubjectFilter === "all"
      ? allTeachers
      : allTeachers.filter((t) => matchingTeacherIds.has(t.id));

  // Matières disponibles dans la modale de création selon la classe choisie
  const availableSubjectsForModal = assignedSubjects.filter(
    (s) => s.classGroupId === selectedModalClassId
  );

  // Matières disponibles dans la modale d'édition selon la classe choisie
  const availableSubjectsForEditModal = assignedSubjects.filter(
    (s) => s.classGroupId === editSelectedClassId
  );

  // Mise à jour de la matière dans la modale quand la classe change
  const handleModalClassChange = (classId: string) => {
    setSelectedModalClassId(classId);
    const subjectsInClass = assignedSubjects.filter((s) => s.classGroupId === classId);
    if (subjectsInClass.length > 0) {
      setSelectedSubjectId(subjectsInClass[0].id);
    } else {
      setSelectedSubjectId("");
    }
  };

  const handleEditModalClassChange = (classId: string) => {
    setEditSelectedClassId(classId);
    const subjectsInClass = assignedSubjects.filter((s) => s.classGroupId === classId);
    if (subjectsInClass.length > 0) {
      setEditSelectedSubjectId(subjectsInClass[0].id);
    } else {
      setEditSelectedSubjectId("");
    }
  };

  const filteredAssignments = assignments.filter((a) => {
    // Filtre par classe (appliqué uniquement après clic sur « Appliquer »)
    if (appliedFilters.classId !== "all") {
      if (!assignmentMatchesClass(a, appliedFilters.classId)) return false;
    }
    // Filtre par matière
    if (appliedFilters.subject !== "all") {
      if (appliedFilters.classId === "all") {
        // Filtre par nom de matière distinct
        const subName = a.subject?.name || assignedSubjects.find((s) => s.id === a.subjectId)?.name;
        if (subName !== appliedFilters.subject) return false;
      } else {
        // Filtre par ID de matière spécifique dans la classe
        if (a.subjectId !== appliedFilters.subject) return false;
      }
    }
    // Filtre par enseignant (pour admin & profs)
    if (appliedFilters.teacherId !== "all") {
      const teacherId = a.teacherId || a.teacher?.id;
      if (teacherId !== appliedFilters.teacherId) return false;
    }
    // Filtre de recherche textuelle (titre, description, matière, classe, nom/prénom/email du prof)
    if (appliedFilters.search.trim()) {
      const q = appliedFilters.search.toLowerCase().trim();
      const matchTitle = a.title.toLowerCase().includes(q);
      const matchDesc = a.description?.toLowerCase().includes(q);
      const matchSub = a.subject?.name?.toLowerCase().includes(q);
      const matchClass = a.className?.toLowerCase().includes(q);
      const teacherFullName = `${a.teacher?.firstName || ""} ${a.teacher?.lastName || ""}`.toLowerCase();
      const teacherEmail = (a.teacher?.email || "").toLowerCase();
      const matchTeacher = teacherFullName.includes(q) || teacherEmail.includes(q);
      if (!matchTitle && !matchDesc && !matchSub && !matchClass && !matchTeacher) return false;
    }
    return true;
  });

  // 1. Créer un devoir
  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !selectedSubjectId) return;
    setCreating(true);

    try {
      let attachmentUrl = "";
      let attachmentName = "";

      // Upload du fichier sujet si fourni
      if (attachmentFile) {
        setUploadingAttachment(true);
        try {
          const formData = new FormData();
          formData.append("file", attachmentFile);
          formData.append("folder", "subjects");
          formData.append("assignmentId", "new");

          const res = await fetch("/api/assignments/upload", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          if (data.success) {
            attachmentUrl = data.fileUrl;
            attachmentName = data.fileName;
          } else {
            console.warn("Upload returned error:", data.error);
          }
        } catch (uploadErr) {
          console.error("Attachment upload error:", uploadErr);
        } finally {
          setUploadingAttachment(false);
        }
      }

      const res = await createAssignmentAction({
        subjectId: selectedSubjectId,
        teacherId: isSupervisionOnly ? selectedTeacherId : teacher.id,
        assignmentType,
        questions: assignmentType === "FILE" ? undefined : quizQuestions,
        title: title.trim(),
        description: description.trim(),
        dueDate: new Date(dueDate).toISOString(),
        attachmentUrl,
        attachmentName,
        maxPoints,
      });

      if (res.success && res.data) {
        const subjectObj = assignedSubjects.find((s) => s.id === selectedSubjectId);
        const assignedTeacherObj =
          allTeachers.find((t) => t.id === res.data.teacherId) || (teacher as any);

        const newAssign: Assignment = {
          id: res.data.id,
          subjectId: res.data.subjectId,
          teacherId: res.data.teacherId,
          title: res.data.title,
          description: res.data.description,
          dueDate: res.data.dueDate,
          attachmentUrl: res.data.attachmentUrl,
          attachmentName: res.data.attachmentName,
          maxPoints: res.data.maxPoints,
          createdAt: res.data.createdAt,
          solutionUrl: null,
          solutionName: null,
          solutionText: null,
          solutionPublished: false,
          subject: subjectObj,
          teacher: assignedTeacherObj,
          submissionsCount: 0,
          gradedCount: 0,
          className: subjectObj?.className || "Classe",
        };

        setAssignments([newAssign, ...assignments]);
        setCreateModalOpen(false);
        setTitle("");
        setDescription("");
        setAssignmentType("FILE");
        setQuizQuestions([]);
        setAttachmentFile(null);
        setSaveSuccessToast("Devoir créé et publié avec succès !");
        setTimeout(() => setSaveSuccessToast(null), 3000);
      } else {
        alert(res.error || "Erreur lors de la création du devoir.");
      }
    } catch (err: any) {
      console.error("Creation error:", err);
      alert(err?.message || "Une erreur inattendue est survenue lors de la création du devoir.");
    } finally {
      setCreating(false);
    }
  };

  // 1b. Ouvrir la modale d'édition d'un devoir
  const handleOpenEdit = (assignment: Assignment) => {
    setEditModalAssignment(assignment);
    setEditTitle(assignment.title);
    setEditDescription(assignment.description || "");
    try {
      const d = new Date(assignment.dueDate);
      const localISO = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      setEditDueDate(localISO);
    } catch {
      setEditDueDate(assignment.dueDate);
    }
    setEditMaxPoints(assignment.maxPoints || 20);

    const sub = assignedSubjects.find((s) => s.id === assignment.subjectId);
    const classId = sub?.classGroupId || (distinctClasses.length > 0 ? distinctClasses[0].id : "");
    setEditSelectedClassId(classId);
    setEditSelectedSubjectId(assignment.subjectId);
    setEditSelectedTeacherId(assignment.teacherId || assignment.teacher?.id || teacher.id);
    setEditAttachmentFile(null);
    setEditRemoveAttachment(false);
  };

  // 1c. Enregistrer les modifications du devoir
  const handleUpdateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalAssignment || !editTitle.trim() || !editSelectedSubjectId) return;
    setEditing(true);

    let finalAttachmentUrl: string | null | undefined = undefined;
    let finalAttachmentName: string | null | undefined = undefined;

    if (editRemoveAttachment) {
      finalAttachmentUrl = null;
      finalAttachmentName = null;
    }

    // Upload d'un nouveau fichier de sujet
    if (editAttachmentFile) {
      setEditUploadingAttachment(true);
      try {
        const formData = new FormData();
        formData.append("file", editAttachmentFile);
        formData.append("folder", "subjects");
        formData.append("assignmentId", editModalAssignment.id);

        const res = await fetch("/api/assignments/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.success) {
          finalAttachmentUrl = data.fileUrl;
          finalAttachmentName = data.fileName;
        }
      } catch (uploadErr) {
        console.error("Edit attachment upload error:", uploadErr);
      } finally {
        setEditUploadingAttachment(false);
      }
    }

    const res = await updateAssignmentAction({
      id: editModalAssignment.id,
      subjectId: editSelectedSubjectId,
      teacherId: isSupervisionOnly ? editSelectedTeacherId : undefined,
      title: editTitle.trim(),
      description: editDescription.trim(),
      dueDate: new Date(editDueDate).toISOString(),
      attachmentUrl: finalAttachmentUrl,
      attachmentName: finalAttachmentName,
      maxPoints: editMaxPoints,
    });

    if (res.success && res.data) {
      const subjectObj = assignedSubjects.find((s) => s.id === editSelectedSubjectId);
      const assignedTeacherObj =
        allTeachers.find((t) => t.id === res.data.teacherId) ||
        (res.data.teacher ? res.data.teacher : editModalAssignment.teacher);

      const updatedAssignment: Assignment = {
        ...editModalAssignment,
        subjectId: res.data.subjectId,
        teacherId: res.data.teacherId,
        title: res.data.title,
        description: res.data.description,
        dueDate: res.data.dueDate,
        attachmentUrl:
          res.data.attachmentUrl !== undefined
            ? res.data.attachmentUrl
            : editModalAssignment.attachmentUrl,
        attachmentName:
          res.data.attachmentName !== undefined
            ? res.data.attachmentName
            : editModalAssignment.attachmentName,
        maxPoints: res.data.maxPoints,
        subject: subjectObj || editModalAssignment.subject,
        teacher: assignedTeacherObj as any,
        className: subjectObj?.className || editModalAssignment.className,
      };

      setAssignments((prev) =>
        prev.map((a) => (a.id === editModalAssignment.id ? updatedAssignment : a))
      );

      if (gradingAssignment?.id === editModalAssignment.id) {
        setGradingAssignment(updatedAssignment);
      }

      setEditModalAssignment(null);
      setSaveSuccessToast("Devoir modifié avec succès !");
      setTimeout(() => setSaveSuccessToast(null), 3000);
    } else {
      alert(res.error || "Erreur lors de la modification du devoir.");
    }
    setEditing(false);
  };

  // 2. Supprimer un devoir (Professeur & Administrateur)
  const handleDeleteAssignment = async (assignmentId: string, title?: string) => {
    const msg = title
      ? `Voulez-vous vraiment supprimer définitivement le devoir « ${title} » ainsi que toutes les copies et notes associées ?`
      : "Voulez-vous vraiment supprimer ce devoir et toutes les copies associées ?";

    if (!confirm(msg)) return;

    setDeletingAssignmentId(assignmentId);

    // Sauvegarde pour rollback en cas d'échec
    const previousAssignments = [...assignments];
    const previousGrading = gradingAssignment;

    // Mise à jour optimiste immédiate dans l'interface
    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    if (gradingAssignment?.id === assignmentId) {
      setGradingAssignment(null);
    }

    try {
      const res = await deleteAssignmentAction(assignmentId);
      if (res.success) {
        setSaveSuccessToast(`Devoir « ${title || ""} » supprimé définitivement.`);
        setTimeout(() => setSaveSuccessToast(null), 3000);
      } else {
        // Rollback
        setAssignments(previousAssignments);
        setGradingAssignment(previousGrading);
        alert(res.error || "Erreur lors de la suppression du devoir.");
      }
    } catch (err: any) {
      // Rollback
      setAssignments(previousAssignments);
      setGradingAssignment(previousGrading);
      alert(err?.message || "Erreur inattendue lors de la suppression.");
    } finally {
      setDeletingAssignmentId(null);
    }
  };

  // 3. Ouvrir le panneau de correction / consultation
  const handleOpenGrading = async (assignment: Assignment) => {
    setGradingAssignment(assignment);
    setGradingLoading(true);
    setModalStudentFilter("all");

    const res = await fetchAssignmentSubmissionsAction(assignment.id);
    if (res.success) {
      setGradingStudents(res.students || []);
      setGradingSubmissions(res.submissions || []);
      setEditingGradeStudentIds({});

      // Initialiser les champs de saisie pour chaque élève
      const initialInputs: Record<string, { grade: string; feedback: string }> = {};
      (res.students || []).forEach((st: any) => {
        const sub = (res.submissions || []).find((s: any) => s.studentId === st.id);
        initialInputs[st.id] = {
          grade: sub?.grade !== null && sub?.grade !== undefined ? String(sub.grade) : "",
          feedback: sub?.feedback || "",
        };
      });
      setGradeInputs(initialInputs);
    }
    setGradingLoading(false);
  };

  // 4. Enregistrer la note d'un élève (Professeur uniquement)
  const handleSaveGrade = async (studentId: string) => {
    if (!gradingAssignment || isSupervisionOnly) return;

    const inputData = gradeInputs[studentId] || { grade: "", feedback: "" };
    const numGrade = parseFloat(inputData.grade);

    if (isNaN(numGrade) || numGrade < 0 || numGrade > (gradingAssignment.maxPoints || 20)) {
      alert(`Veuillez entrer une note valide entre 0 et ${gradingAssignment.maxPoints || 20}.`);
      return;
    }

    setSavingGrades((prev) => ({ ...prev, [studentId]: true }));

    const res = await gradeSubmissionAction({
      assignmentId: gradingAssignment.id,
      studentId,
      grade: numGrade,
      feedback: inputData.feedback,
    });

    if (res.success) {
      // Mettre à jour les soumissions locales
      const existingSubIndex = gradingSubmissions.findIndex((s) => s.studentId === studentId);
      if (existingSubIndex >= 0) {
        const updated = [...gradingSubmissions];
        updated[existingSubIndex] = {
          ...updated[existingSubIndex],
          grade: numGrade,
          feedback: inputData.feedback,
          status: "graded",
        };
        setGradingSubmissions(updated);
      } else {
        setGradingSubmissions([
          ...gradingSubmissions,
          {
            assignmentId: gradingAssignment.id,
            studentId: studentId,
            grade: numGrade,
            feedback: inputData.feedback,
            status: "graded",
          },
        ]);
      }

      // Mettre à jour le compteur global de l'assignation
      setAssignments((prev) =>
        prev.map((a) => {
          if (a.id === gradingAssignment.id) {
            const hasGradedBefore = !!gradingSubmissions.find(
              (s) => s.studentId === studentId && s.grade !== null
            );
            return {
              ...a,
              gradedCount: hasGradedBefore ? a.gradedCount : (a.gradedCount || 0) + 1,
            };
          }
          return a;
        })
      );

      // Verrouiller la saisie en mode "enregistré"
      setEditingGradeStudentIds((prev) => ({ ...prev, [studentId]: false }));
      setSaveSuccessToast("🎉 Note et appréciation enregistrées avec succès !");
      setTimeout(() => setSaveSuccessToast(null), 3000);
    } else {
      alert(res.error || "Erreur lors de l'enregistrement de la note.");
    }

    setSavingGrades((prev) => ({ ...prev, [studentId]: false }));
  };

  // 5. Ouvrir la modale de gestion du corrigé
  const handleOpenSolution = (assignment: Assignment) => {
    setSolutionModalAssignment(assignment);
    setSolutionFile(null);
    setSolutionText(assignment.solutionText || "");
    setSolutionPublished(!!assignment.solutionPublished);
  };

  // 6. Enregistrer le corrigé
  const handleSaveSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solutionModalAssignment) return;
    setSavingSolution(true);

    let finalSolutionUrl = solutionModalAssignment.solutionUrl || "";
    let finalSolutionName = solutionModalAssignment.solutionName || "";

    if (solutionFile) {
      try {
        const formData = new FormData();
        formData.append("file", solutionFile);
        formData.append("folder", "solutions");
        formData.append("assignmentId", solutionModalAssignment.id);

        const res = await fetch("/api/assignments/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.success) {
          finalSolutionUrl = data.fileUrl;
          finalSolutionName = data.fileName;
        }
      } catch (uploadErr) {
        console.error("Solution file upload error:", uploadErr);
      }
    }

    const res = await saveAssignmentSolutionAction({
      assignmentId: solutionModalAssignment.id,
      solutionUrl: finalSolutionUrl,
      solutionName: finalSolutionName,
      solutionText: solutionText.trim(),
      solutionPublished,
    });

    if (res.success) {
      setAssignments((prev) =>
        prev.map((a) => {
          if (a.id === solutionModalAssignment.id) {
            return {
              ...a,
              solutionUrl: finalSolutionUrl || null,
              solutionName: finalSolutionName || null,
              solutionText: solutionText.trim() || null,
              solutionPublished: solutionPublished,
            };
          }
          return a;
        })
      );
      setSolutionModalAssignment(null);
      setSaveSuccessToast(
        solutionPublished
          ? "Corrigé enregistré et publié aux élèves avec succès !"
          : "Corrigé enregistré (Actuellement masqué aux élèves)."
      );
      setTimeout(() => setSaveSuccessToast(null), 3500);
    } else {
      alert(res.error || "Erreur lors de l'enregistrement du corrigé.");
    }
    setSavingSolution(false);
  };

  const totalAssignments = assignments.length;
  const totalSubmissions = assignments.reduce((acc, a) => acc + (a.submissionsCount || 0), 0);
  const totalGraded = assignments.reduce((acc, a) => acc + (a.gradedCount || 0), 0);
  const totalCopiesToGrade = assignments.reduce(
    (acc, a) => acc + Math.max(0, (a.submissionsCount || 0) - (a.gradedCount || 0)),
    0
  );

  const countToGrade = filteredAssignments.filter(
    (a) => (a.submissionsCount || 0) > (a.gradedCount || 0)
  ).length;
  const countGraded = filteredAssignments.filter(
    (a) => (a.submissionsCount || 0) > 0 && (a.gradedCount || 0) >= (a.submissionsCount || 0)
  ).length;
  const countPending = filteredAssignments.filter(
    (a) => (a.submissionsCount || 0) === 0
  ).length;

  const displayedAssignments = filteredAssignments.filter((a) => {
    if (activeStatusTab === "to-grade") {
      return (a.submissionsCount || 0) > (a.gradedCount || 0);
    }
    if (activeStatusTab === "graded") {
      return (a.submissionsCount || 0) > 0 && (a.gradedCount || 0) >= (a.submissionsCount || 0);
    }
    if (activeStatusTab === "pending") {
      return (a.submissionsCount || 0) === 0;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange/10 text-orange text-xs font-bold uppercase tracking-wider mb-2">
            {isSupervisionOnly ? <Eye className="w-3.5 h-3.5" /> : <FileCheck className="w-3.5 h-3.5" />}
            {isSupervisionOnly ? "Supervision Pédagogique (Consultation)" : "Pédagogie & Évaluations"}
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            {isSupervisionOnly ? "Devoirs & Copies des Élèves" : "Devoirs & Corrections"}
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            {isSupervisionOnly
              ? "Supervisez l'ensemble des devoirs donnés par les professeurs, les copies remises par les élèves et les évaluations attribuées."
              : "Donnez des devoirs à vos élèves, récupérez leurs copies et attribuez les notes sur 20 avec vos appréciations."}
          </p>
        </div>

        <button
          onClick={() => {
            if (distinctClasses.length > 0) {
              handleModalClassChange(distinctClasses[0].id);
            }
            setCreateModalOpen(true);
          }}
          disabled={assignedSubjects.length === 0}
          className="bg-orange hover:bg-orange/90 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-orange/20 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 self-start md:self-auto"
        >
          <Plus className="w-5 h-5" />
          {isSupervisionOnly ? "Donner / Assigner un devoir" : "Donner un devoir"}
        </button>
      </div>

      {/* KPI Stats Interactifs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveStatusTab("all")}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-sm ${
            activeStatusTab === "all"
              ? "bg-white border-navy ring-2 ring-navy/15 shadow-md"
              : "bg-white border-navy/5 hover:border-navy/20"
          }`}
        >
          <div className="flex items-center justify-between text-navy/60 text-xs font-bold uppercase mb-2">
            <span>Devoirs Donnés</span>
            <FileText className="w-4 h-4 text-orange" />
          </div>
          <div className="text-3xl font-black text-navy">{totalAssignments}</div>
          <div className="text-xs text-navy/50 font-medium mt-1">Tous vos devoirs publiés</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveStatusTab("to-grade")}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-sm relative overflow-hidden ${
            activeStatusTab === "to-grade"
              ? "bg-blue-50/70 border-orange ring-2 ring-orange/30 shadow-md"
              : "bg-white border-navy/5 hover:border-orange/30 hover:bg-orange/5"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase mb-2">
            <span className={totalCopiesToGrade > 0 ? "text-orange-dark" : "text-navy/60"}>
              À Corriger
            </span>
            <div className="flex items-center gap-1">
              {totalCopiesToGrade > 0 && (
                <span className="bg-orange text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                  Priorité
                </span>
              )}
              <Clock className="w-4 h-4 text-orange" />
            </div>
          </div>
          <div className="text-3xl font-black text-orange-dark">{totalCopiesToGrade} <span className="text-sm font-bold text-navy/40">copie(s)</span></div>
          <div className="text-xs text-orange font-bold mt-1">
            {countToGrade > 0 ? `${countToGrade} devoir(s) avec copies en attente` : "Toutes les copies sont notées"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveStatusTab("graded")}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-sm ${
            activeStatusTab === "graded"
              ? "bg-emerald-50/60 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md"
              : "bg-white border-navy/5 hover:border-emerald-300 hover:bg-emerald-50/20"
          }`}
        >
          <div className="flex items-center justify-between text-navy/60 text-xs font-bold uppercase mb-2">
            <span>Copies Notées</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-black text-emerald-700">
            {totalGraded} <span className="text-sm font-normal text-navy/40">/ {totalSubmissions}</span>
          </div>
          <div className="text-xs text-emerald-800 font-semibold mt-1">
            {totalSubmissions > 0
              ? `${Math.round((totalGraded / totalSubmissions) * 100)}% de complétion des notes`
              : "Aucune copie remise"}
          </div>
        </button>
      </div>

      {/* Barre de Filtres Avancée : Classe, Matière, Professeur & Recherche */}
      <div className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-5">
        {/* En-tête des filtres avec Reset */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-orange" />
            <h3 className="text-sm font-black text-navy uppercase tracking-wider">
              {isSupervisionOnly
                ? "Filtres & Recherche par Classe, Matière et Professeur"
                : "Filtres & Recherche par Classe et Matière"}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleApplyFilters}
              className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs ${
                hasPendingFilterChanges
                  ? "bg-orange hover:bg-orange/90 text-white"
                  : "bg-navy hover:bg-navy/90 text-white"
              }`}
            >
              Appliquer
            </button>
            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="text-xs font-bold text-orange hover:text-orange/80 flex items-center gap-1.5 cursor-pointer bg-orange/5 px-3 py-1.5 rounded-xl border border-orange/20 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}

            <div className="text-xs font-bold text-navy/60 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange"></span>
              <span><strong>{displayedAssignments.length}</strong> devoir(s) affiché(s)</span>
            </div>
          </div>
        </div>

        {/* Onglets de Statut d'évaluation rapides */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-navy/10 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveStatusTab("all")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeStatusTab === "all"
                ? "bg-navy text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>📂 Tous les devoirs</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
              activeStatusTab === "all" ? "bg-white/20 text-white" : "bg-navy/10 text-navy/60"
            }`}>
              {filteredAssignments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("to-grade")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeStatusTab === "to-grade"
                ? "bg-orange text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>🚨 À corriger en priorité</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
              activeStatusTab === "to-grade"
                ? "bg-white/20 text-white"
                : countToGrade > 0
                ? "bg-orange/20 text-orange-dark font-black animate-pulse"
                : "bg-navy/10 text-navy/60"
            }`}>
              {countToGrade}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("graded")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeStatusTab === "graded"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>✅ 100% Corrigés</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
              activeStatusTab === "graded" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"
            }`}>
              {countGraded}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("pending")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeStatusTab === "pending"
                ? "bg-navy text-white shadow-sm"
                : "text-navy/70 hover:text-navy hover:bg-white"
            }`}
          >
            <span>⏳ En attente de dépôts</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
              activeStatusTab === "pending" ? "bg-white/20 text-white" : "bg-navy/10 text-navy/60"
            }`}>
              {countPending}
            </span>
          </button>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isSupervisionOnly && allTeachers.length > 0 ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-3.5 items-center`}>
          {/* 1. Filtre par Classe */}
          <div>
            <label className="block text-[11px] font-bold text-navy/60 uppercase mb-1.5 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-navy/70" />
              <span>1. Filtrer par Classe</span>
            </label>
            <div className="relative">
              <select
                value={selectedClassFilter}
                onChange={(e) => {
                  setSelectedClassFilter(e.target.value);
                  setSelectedSubjectFilter("all");
                  setSelectedTeacherFilter("all");
                }}
                className={`w-full px-4 py-3 rounded-2xl text-xs font-bold transition-all border outline-none cursor-pointer appearance-none ${
                  selectedClassFilter !== "all"
                    ? "bg-orange/10 border-orange text-orange-dark font-black shadow-xs"
                    : "bg-blue-vlight/40 border-navy/10 text-navy hover:border-navy/20"
                }`}
              >
                <option value="all">🏫 Toutes les classes</option>
                {distinctClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-navy/40 text-xs">
                ▼
              </div>
            </div>
          </div>

          {/* 2. Filtre par Matière (filtré selon la classe) */}
          <div>
            <label className="block text-[11px] font-bold text-navy/60 uppercase mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-turquoise" />
              <span>2. Filtrer par Matière</span>
            </label>
            <div className="relative">
              <select
                value={selectedSubjectFilter}
                onChange={(e) => {
                  setSelectedSubjectFilter(e.target.value);
                  setSelectedTeacherFilter("all");
                }}
                disabled={selectedClassFilter !== "all" && availableSubjectsInSelectedClass.length === 0}
                className={`w-full px-4 py-3 rounded-2xl text-xs font-bold transition-all border outline-none cursor-pointer appearance-none disabled:opacity-50 ${
                  selectedSubjectFilter !== "all"
                    ? "bg-orange/10 border-orange text-orange-dark font-black shadow-xs"
                    : "bg-blue-vlight/40 border-navy/10 text-navy hover:border-navy/20"
                }`}
              >
                <option value="all">
                  {selectedClassFilter === "all"
                    ? "📚 Toutes mes matières"
                    : availableSubjectsInSelectedClass.length === 0
                    ? "Aucune matière pour cette classe"
                    : `📚 Matières de la classe (${availableSubjectsInSelectedClass.length})`}
                </option>
                {selectedClassFilter === "all"
                  ? distinctSubjectNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))
                  : availableSubjectsInSelectedClass.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-navy/40 text-xs">
                ▼
              </div>
            </div>
          </div>

          {/* 3. Filtre par Professeur (filtré selon la classe et la matière) */}
          {isSupervisionOnly && allTeachers.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-navy/60 uppercase mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-orange" />
                <span>3. Enseignant assigné</span>
              </label>
              <div className="relative">
                <select
                  value={selectedTeacherFilter}
                  onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                  disabled={(selectedClassFilter !== "all" || selectedSubjectFilter !== "all") && availableTeachersForFilter.length === 0}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold transition-all border outline-none cursor-pointer appearance-none disabled:opacity-50 ${
                    selectedTeacherFilter !== "all"
                      ? "bg-orange/10 border-orange text-orange-dark font-black shadow-xs"
                      : "bg-blue-vlight/40 border-navy/10 text-navy hover:border-navy/20"
                  }`}
                >
                  <option value="all">
                    {selectedClassFilter === "all" && selectedSubjectFilter === "all"
                      ? "👨‍🏫 Tous les professeurs"
                      : availableTeachersForFilter.length === 0
                      ? "Aucun professeur assigné"
                      : `👨‍🏫 Professeurs (${availableTeachersForFilter.length})`}
                  </option>
                  {availableTeachersForFilter.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firstName} {t.lastName}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-navy/40 text-xs">
                  ▼
                </div>
              </div>
            </div>
          )}

          {/* 4. Recherche textuelle (valider avec Entrée ou Appliquer) */}
          <div>
            <label className="block text-[11px] font-bold text-navy/60 uppercase mb-1.5 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-navy/40" />
              <span>{isSupervisionOnly && allTeachers.length > 0 ? "4." : "3."} Recherche (Entrée ou Appliquer)</span>
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Titre, matière, nom du prof..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyFilters();
                  }
                }}
                className="w-full pl-10 pr-9 py-3 bg-blue-vlight/40 border border-navy/10 rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 outline-none focus:border-orange focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/40 hover:text-navy p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Liste des devoirs */}
      {assignedSubjects.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-3">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-navy">Aucune matière assignée</h3>
          <p className="text-xs text-navy/60 max-w-md mx-auto">
            L&apos;administrateur doit vous assigner au moins une matière dans une classe pour que vous puissiez donner des devoirs.
          </p>
        </div>
      ) : displayedAssignments.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-orange/10 text-orange flex items-center justify-center mx-auto">
            {activeStatusTab === "to-grade" ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            ) : (
              <FileCheck className="w-8 h-8" />
            )}
          </div>
          <h3 className="text-lg font-bold text-navy">
            {activeStatusTab === "to-grade"
              ? "Excellente nouvelle ! Aucune copie en attente de correction"
              : activeStatusTab === "graded"
              ? "Aucun devoir 100% corrigé pour le moment"
              : activeStatusTab === "pending"
              ? "Aucun devoir en attente de dépôts élèves"
              : "Aucun devoir trouvé avec ces critères"}
          </h3>
          <p className="text-xs text-navy/60 max-w-md mx-auto">
            {activeStatusTab === "to-grade"
              ? "Toutes les copies reçues ont été évaluées et notées. Retrouvez vos évaluations dans l'onglet « 100% Corrigés »."
              : hasActiveFilters
              ? "Essayez de modifier ou réinitialiser vos filtres pour afficher d'autres résultats."
              : "Commencez par donner un devoir à l'une de vos classes pour commencer à collecter des copies."}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={resetAllFilters}
              className="bg-navy text-white text-xs font-bold px-6 py-2.5 rounded-xl cursor-pointer hover:bg-navy/90"
            >
              Réinitialiser tous les filtres
            </button>
          ) : (
            <button
              onClick={() => {
                if (distinctClasses.length > 0) {
                  handleModalClassChange(distinctClasses[0].id);
                }
                setCreateModalOpen(true);
              }}
              className="bg-orange text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md cursor-pointer"
            >
              Donner un devoir
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedAssignments.map((assign) => {
            const dueDateObj = new Date(assign.dueDate);
            const isPassed = dueDateObj.getTime() < Date.now();
            const subsCount = assign.submissionsCount ?? (assign as any)._count?.submissions ?? 0;
            const gradedCount = assign.gradedCount ?? 0;
            const unGradedCount = Math.max(0, subsCount - gradedCount);
            const isAllGraded = subsCount > 0 && gradedCount >= subsCount;
            const isAutoQuiz = Array.isArray((assign as any).questions) && (assign as any).questions.length > 0;

            return (
              <div
                key={assign.id}
                className={`bg-white rounded-3xl p-6 border transition-all flex flex-col justify-between space-y-5 hover:shadow-md ${
                  unGradedCount > 0
                    ? "border-orange/30 shadow-sm"
                    : isAllGraded
                    ? "border-emerald-200/80 shadow-xs"
                    : "border-navy/5 shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-black uppercase text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/50">
                        {assign.subject?.name || "Matière"}
                      </span>
                      <span className="text-[11px] font-bold text-navy/70 bg-slate-100 px-2.5 py-0.5 rounded-full border border-navy/5">
                        {assign.className}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEdit(assign);
                        }}
                        className="text-navy/40 hover:text-orange hover:bg-orange/10 p-1.5 rounded-xl transition-all cursor-pointer border border-transparent hover:border-orange/20"
                        title="Modifier ce devoir"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingAssignmentId === assign.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAssignment(assign.id, assign.title);
                        }}
                        className="text-navy/40 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-200 disabled:opacity-50"
                        title="Supprimer ce devoir"
                      >
                        {deletingAssignmentId === assign.id ? (
                          <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Badge de statut d'évaluation + Mode de correction */}
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                        isAutoQuiz
                          ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {isAutoQuiz ? "🤖 Auto-corrigé (QCM)" : "👨‍🏫 Correction manuelle"}
                    </span>
                    {unGradedCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange/15 text-orange-dark text-xs font-black border border-orange/30 animate-pulse">
                        <Clock className="w-3.5 h-3.5 text-orange" />
                        🚨 À corriger : {unGradedCount} copie{unGradedCount > 1 ? "s" : ""} en attente
                      </span>
                    ) : isAllGraded ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-black border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ✅ 100% Corrigé ({gradedCount}/{subsCount})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-navy/60 text-xs font-bold border border-navy/5">
                        <Clock className="w-3.5 h-3.5 text-navy/40" />
                        ⏳ 0 copie reçue pour l&apos;instant
                      </span>
                    )}
                  </div>

                  <h3 className="font-black text-navy text-base leading-snug mb-2">
                    {assign.title}
                  </h3>

                  {assign.description && (
                    <p className="text-xs text-navy/60 line-clamp-2 leading-relaxed mb-4">
                      {assign.description}
                    </p>
                  )}

                  {/* Date limite & Pièce jointe */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-navy/70">
                      <Clock className="w-3.5 h-3.5 text-orange shrink-0" />
                      <span>
                        À rendre pour le :{" "}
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

                    {assign.attachmentUrl && (
                      <AttachmentActionCard
                        url={assign.attachmentUrl}
                        fileName={assign.attachmentName || "Sujet_du_devoir"}
                        label="Sujet officiel du devoir"
                        onView={openDocumentViewer}
                      />
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-navy/5 space-y-3">
                  {/* Jauge & Progression des corrections */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-navy/60 font-medium">Corrections :</span>
                      <span className="font-black text-navy">
                        <span className={unGradedCount > 0 ? "text-orange-dark font-black" : "text-emerald-700 font-black"}>
                          {gradedCount} / {subsCount} notée{gradedCount > 1 ? "s" : ""}
                        </span>
                        {subsCount > 0 && (
                          <span className="text-navy/40 text-[11px] font-bold ml-1">
                            ({Math.round((gradedCount / subsCount) * 100)}%)
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isAllGraded
                            ? "bg-emerald-500"
                            : unGradedCount > 0
                            ? "bg-orange"
                            : "bg-slate-200"
                        }`}
                        style={{ width: `${subsCount > 0 ? Math.min(100, (gradedCount / subsCount) * 100) : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Statut du corrigé */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] font-bold text-navy/50">Corrigé officiel :</span>
                    {assign.solutionPublished && (assign.solutionUrl || assign.solutionText) ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                        <Lightbulb className="w-3 h-3 text-amber-500" />
                        Publié aux élèves
                      </span>
                    ) : assign.solutionUrl || assign.solutionText ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60">
                        <Lightbulb className="w-3 h-3 text-amber-500" />
                        Prêt (Masqué)
                      </span>
                    ) : (
                      <span className="text-[10px] text-navy/40 font-medium italic">Non renseigné</span>
                    )}
                  </div>

                  {/* Bouton d'action principal dynamique */}
                  <button
                    onClick={() => handleOpenGrading(assign)}
                    className={`w-full font-black text-xs py-3 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                      unGradedCount > 0
                        ? "bg-orange hover:bg-orange/90 text-white shadow-orange/20 animate-in zoom-in-95"
                        : isAllGraded
                        ? "bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-700/20"
                        : "bg-navy hover:bg-turquoise text-white"
                    }`}
                  >
                    {isSupervisionOnly ? (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>Consulter les copies &amp; Notes ➔</span>
                      </>
                    ) : unGradedCount > 0 ? (
                      <>
                        <Award className="w-4 h-4" />
                        <span>✍️ Corriger les copies ({unGradedCount} en attente) ➔</span>
                      </>
                    ) : isAllGraded ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>✓ Consulter les notes &amp; retours ({gradedCount} notés) ➔</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4" />
                        <span>👥 Suivre les dépôts (0 copie reçue) ➔</span>
                      </>
                    )}
                  </button>

                  {!isSupervisionOnly && (
                    <button
                      onClick={() => handleOpenSolution(assign)}
                      className="w-full bg-blue-vlight/70 hover:bg-orange/10 hover:text-orange text-navy/80 font-bold text-xs py-2.5 rounded-2xl border border-navy/5 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      <span>{assign.solutionUrl || assign.solutionText ? "Gérer le Corrigé / Solution" : "+ Ajouter le Corrigé officiel"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODALE : Créer un devoir (Sélection Classe -> Matière) */}
      {createModalOpen && (
        <div className={`fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto ${cameraOpen ? "hidden" : ""}`}>
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                  Évaluation &amp; Travaux
                </span>
                <h3 className="text-xl font-black text-navy">Donner un Nouveau Devoir</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              {/* Étape 1 : Choisir la Classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-navy/70" />
                  <span>1. Classe ciblée</span>
                </label>
                <select
                  value={selectedModalClassId}
                  onChange={(e) => handleModalClassChange(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {distinctClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Étape 2 : Choisir la Matière de cette Classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-turquoise" />
                  <span>2. Matière</span>
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {availableSubjectsForModal.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Étape 3 (Admin) : Assigner au Professeur */}
              {isSupervisionOnly && allTeachers.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-orange" />
                    <span>3. Assigner au Professeur</span>
                  </label>
                  <select
                    value={selectedTeacherId}
                    onChange={(e) => setSelectedTeacherId(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                  >
                    {allTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        👨‍🏫 {t.firstName} {t.lastName} ({t.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Titre du Devoir
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dissertation : Les figures de style en poésie"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Consignes &amp; Instructions
                </label>
                <textarea
                  rows={3}
                  placeholder="Expliquez les consignes, le barème et les attentes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Date &amp; Heure limite
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Note Maximale
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={maxPoints}
                    onChange={(e) => setMaxPoints(parseInt(e.target.value) || 20)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Type de devoir & Éditeur QCM / Vrai-Faux */}
              <QuizQuestionsEditor
                assignmentType={assignmentType}
                onTypeChange={setAssignmentType}
                questions={quizQuestions}
                onChange={setQuizQuestions}
              />

              {/* Pièce jointe optionnelle */}
              {assignmentType === "FILE" && (
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Document joint / Sujet (PDF, Word, Photo)
                </label>

                {attachmentFile ? (
                  <div className="bg-teal-50 border border-turquoise/30 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-teal-dark shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-bold text-navy truncate">{attachmentFile.name}</div>
                        <div className="text-[10px] text-navy/50">{(attachmentFile.size / 1024).toFixed(1)} Ko</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachmentFile(null)}
                      className="text-navy/40 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 cursor-pointer transition-colors"
                      title="Changer de fichier"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="border-2 border-dashed border-navy/15 hover:border-turquoise bg-blue-vlight/40 hover:bg-blue-vlight/80 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all">
                      <UploadCloud className="w-4 h-4 text-turquoise" />
                      <span className="text-xs font-bold text-navy">Choisir un fichier</span>
                      <span className="text-[10px] text-navy/40">PDF, Word, Image</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                        onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setCameraOpen(true)}
                      className="border-2 border-dashed border-orange/30 hover:border-orange bg-orange/5 hover:bg-orange/10 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all text-orange"
                    >
                      <Camera className="w-4 h-4 text-orange" />
                      <span className="text-xs font-bold">Prendre une photo 📸</span>
                      <span className="text-[10px] text-orange/70">Tableau / Exercice</span>
                    </button>
                  </div>
                )}
              </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || uploadingAttachment || !title.trim()}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {creating || uploadingAttachment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Publication...</span>
                    </>
                  ) : (
                    <span>Publier le devoir ➔</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PANNEAU / MODALE DE NOTATION OU DE SUPERVISION */}
      {gradingAssignment && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl border border-navy/5 space-y-6 max-h-[90vh] flex flex-col my-auto">
            {/* Header du panneau */}
            <div className="flex items-start justify-between pb-4 border-b border-navy/5 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase text-turquoise bg-turquoise/10 px-2.5 py-0.5 rounded-full">
                    {gradingAssignment.subject?.name}
                  </span>
                  <span className="text-xs text-navy/40 font-bold">
                    {gradingAssignment.className}
                  </span>
                  {gradingAssignment.teacher && (
                    <span className="text-[10px] font-bold text-navy/60 bg-blue-vlight/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <User className="w-3 h-3 text-navy/40" />
                      <span>Prof : {gradingAssignment.teacher.firstName} {gradingAssignment.teacher.lastName}</span>
                    </span>
                  )}
                  {isSupervisionOnly && (
                    <span className="text-[10px] font-bold text-navy/50 bg-navy/5 px-2.5 py-0.5 rounded-full">
                      Consultation Administrateur
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-black text-navy mt-1">
                  {isSupervisionOnly ? "Suivi des Copies :" : "Correction :"} {gradingAssignment.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEdit(gradingAssignment);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-orange hover:bg-orange/10 border border-orange/20 transition-all cursor-pointer flex items-center gap-1.5"
                  title="Modifier les détails de ce devoir"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Modifier</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAssignment(gradingAssignment.id, gradingAssignment.title)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200/60 transition-all cursor-pointer flex items-center gap-1.5"
                  title="Supprimer définitivement ce devoir"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Supprimer le devoir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGradingAssignment(null)}
                  className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer hover:bg-navy/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Toast de confirmation de note */}
            {saveSuccessToast && (
              <div className="p-3 bg-teal-50 border border-turquoise/30 rounded-2xl text-xs font-bold text-teal-dark flex items-center gap-2 animate-in fade-in shrink-0">
                <CheckCircle2 className="w-4 h-4 text-turquoise shrink-0" />
                <span>{saveSuccessToast}</span>
              </div>
            )}

            {/* Filtres des élèves dans la modale */}
            {gradingStudents.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pb-2 border-b border-navy/5 shrink-0">
                <span className="text-[10px] font-black uppercase text-navy/40 mr-1">Filtrer les élèves :</span>
                <button
                  type="button"
                  onClick={() => setModalStudentFilter("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    modalStudentFilter === "all"
                      ? "bg-navy text-white shadow-xs"
                      : "bg-slate-100 text-navy/70 hover:bg-slate-200"
                  }`}
                >
                  👥 Tous ({gradingStudents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalStudentFilter("to-grade")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    modalStudentFilter === "to-grade"
                      ? "bg-orange text-white shadow-xs"
                      : "bg-orange/10 text-orange-dark hover:bg-orange/20"
                  }`}
                >
                  <span>🚨 À corriger</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/40 font-black">
                    {gradingStudents.filter((st) => {
                      const s = gradingSubmissions.find((sub) => sub.studentId === st.id);
                      return !!s?.fileUrl && (s.grade === null || s.grade === undefined);
                    }).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalStudentFilter("graded")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    modalStudentFilter === "graded"
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <span>✅ Notés</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/40 font-black">
                    {gradingStudents.filter((st) => {
                      const s = gradingSubmissions.find((sub) => sub.studentId === st.id);
                      return s?.grade !== null && s?.grade !== undefined;
                    }).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalStudentFilter("not-submitted")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    modalStudentFilter === "not-submitted"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  <span>⚠️ Non rendus</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/40 font-black">
                    {gradingStudents.filter((st) => {
                      const s = gradingSubmissions.find((sub) => sub.studentId === st.id);
                      return !s || !s.fileUrl;
                    }).length}
                  </span>
                </button>
              </div>
            )}

            {/* Liste des élèves et de leurs copies */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {gradingLoading ? (
                <div className="py-12 text-center text-xs text-navy/50 flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-turquoise" />
                  <span>Chargement des copies de la classe...</span>
                </div>
              ) : gradingStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-navy/40 bg-blue-vlight/40 rounded-2xl">
                  Aucun élève inscrit dans cette classe pour le moment.
                </div>
              ) : (
                gradingStudents
                  .filter((st) => {
                    const submission = gradingSubmissions.find((s) => s.studentId === st.id);
                    const isSubmitted = Boolean(
                      submission &&
                        (submission.fileUrl ||
                          submission.submittedAt ||
                          (submission.grade !== null && submission.grade !== undefined))
                    );
                    const isGraded = submission?.grade !== null && submission?.grade !== undefined;
                    if (modalStudentFilter === "to-grade") return isSubmitted && !isGraded;
                    if (modalStudentFilter === "graded") return isGraded;
                    if (modalStudentFilter === "not-submitted") return !isSubmitted;
                    return true;
                  })
                  .map((st) => {
                  const studentName = `${st.firstName || ""} ${st.lastName || ""}`.trim() || st.email;
                  const submission = gradingSubmissions.find((s) => s.studentId === st.id);
                  const isSubmitted = Boolean(
                    submission &&
                      (submission.fileUrl ||
                        submission.submittedAt ||
                        (submission.grade !== null && submission.grade !== undefined))
                  );
                  const isGraded = submission?.grade !== null && submission?.grade !== undefined;
                  const isAutoGraded = Boolean(
                    submission?.feedback &&
                      String(submission.feedback).toLowerCase().includes("correction automatique")
                  );
                  const currentInput = gradeInputs[st.id] || { grade: "", feedback: "" };
                  const isSaving = !!savingGrades[st.id];

                  return (
                    <div
                      key={st.id}
                      className="bg-blue-vlight/30 border border-navy/5 rounded-2xl p-4 sm:p-5 space-y-4 hover:border-turquoise/30 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-navy text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {st.firstName?.[0] || "E"}{st.lastName?.[0] || "L"}
                          </div>
                          <div>
                            <div className="font-bold text-navy text-sm">{studentName}</div>
                            <div className="text-[11px] text-navy/40">{st.email}</div>
                          </div>
                        </div>

                        {/* Statut du dépôt */}
                        <div className="flex flex-wrap items-center gap-2">
                          {isAutoGraded ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                              🤖 QCM auto-corrigé
                            </span>
                          ) : isSubmitted ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-[11px] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-turquoise" />
                              {submission?.fileUrl ? "Copie rendue" : "Rendu (en ligne)"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Non rendu
                            </span>
                          )}

                          {isGraded && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-black">
                              <Award className="w-3.5 h-3.5" />
                              {submission.grade} / {gradingAssignment.maxPoints || 20}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Fichier rendu par l'élève */}
                      {isSubmitted && submission?.fileUrl && (
                        <AttachmentActionCard
                          url={submission.fileUrl}
                          fileName={submission.fileName || "Copie_eleve.pdf"}
                          label={`Copie de ${studentName}`}
                          onView={openDocumentViewer}
                          compact={true}
                        />
                      )}

                      {/* Commentaire laissé par l'élève */}
                      {submission?.studentComment && (
                        <div className="text-xs text-navy/70 italic bg-white/60 p-2.5 rounded-xl border border-navy/5">
                          « {submission.studentComment} »
                        </div>
                      )}

                      {/* Section Note & Appréciation */}
                      {isSupervisionOnly ? (
                        <div className="pt-3 border-t border-navy/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-white/70 p-3 rounded-xl border border-navy/5">
                          {isGraded ? (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black uppercase text-navy/50">Note Enseignant :</span>
                                <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                                  {submission.grade} / {gradingAssignment.maxPoints || 20}
                                </span>
                              </div>
                              {submission.feedback && (
                                <div className="text-xs text-navy/70 italic bg-teal-50/50 p-2 rounded-xl border border-turquoise/10 flex-1">
                                  « {submission.feedback} »
                                </div>
                              )}
                            </>
                          ) : isSubmitted ? (
                            <span className="text-xs text-navy/50 font-medium italic">
                              ⏳ Copie déposée par l&apos;élève — En attente de correction par le professeur.
                            </span>
                          ) : (
                            <span className="text-xs text-red-500/80 font-medium">
                              ⚠️ Devoir non encore rendu par cet élève.
                            </span>
                          )}
                        </div>
                      ) : isGraded && !editingGradeStudentIds[st.id] ? (
                        /* Note enregistrée et verrouillée */
                        <div className="pt-3 border-t border-navy/5 bg-emerald-50/60 border border-emerald-200/80 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase text-emerald-900 tracking-wider">Note attribuée :</span>
                              <span className="font-mono font-black text-emerald-950 bg-white px-3 py-1 rounded-xl border border-emerald-300 text-sm shadow-2xs">
                                {submission.grade} / {gradingAssignment.maxPoints || 20}
                              </span>
                            </div>
                            {submission.feedback && (
                              <div className="text-xs text-navy font-medium italic bg-white/90 px-3 py-1.5 rounded-xl border border-emerald-200/60">
                                « {submission.feedback} »
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs">
                              <Check className="w-3.5 h-3.5" />
                              Note Enregistrée
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setGradeInputs((prev) => ({
                                  ...prev,
                                  [st.id]: {
                                    grade: String(submission.grade),
                                    feedback: submission.feedback || "",
                                  },
                                }));
                                setEditingGradeStudentIds((prev) => ({ ...prev, [st.id]: true }));
                              }}
                              className="text-xs font-bold text-navy/70 hover:text-navy bg-white hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-navy/15 cursor-pointer transition-all flex items-center gap-1.5 shadow-2xs"
                              title="Modifier la note ou le commentaire"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-navy/60" />
                              <span>Modifier</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Formulaire de saisie / modification de note */
                        <div className="pt-3 border-t border-navy/5 space-y-3 bg-slate-50/70 p-3.5 sm:p-4 rounded-2xl border border-navy/10">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-black text-navy uppercase mb-1">
                                Note (/{gradingAssignment.maxPoints || 20}) *
                              </label>
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={gradingAssignment.maxPoints || 20}
                                placeholder="Ex: 15"
                                value={currentInput.grade}
                                onChange={(e) =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [st.id]: { ...prev[st.id], grade: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 bg-white border border-navy/15 rounded-xl text-xs font-black text-navy focus:border-turquoise focus:ring-2 focus:ring-turquoise/20 outline-none"
                              />
                            </div>

                            <div className="sm:col-span-6">
                              <label className="block text-[10px] font-black text-navy uppercase mb-1">
                                Appréciation &amp; Conseils
                              </label>
                              <input
                                type="text"
                                placeholder="Ex: Très bon travail, soigner la présentation..."
                                value={currentInput.feedback}
                                onChange={(e) =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [st.id]: { ...prev[st.id], feedback: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 bg-white border border-navy/15 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:ring-2 focus:ring-turquoise/20 outline-none"
                              />
                            </div>

                            <div className="sm:col-span-3 sm:pt-4 flex items-center gap-1.5">
                              {isGraded && editingGradeStudentIds[st.id] && (
                                <button
                                  type="button"
                                  onClick={() => setEditingGradeStudentIds((prev) => ({ ...prev, [st.id]: false }))}
                                  className="px-2.5 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-slate-200 cursor-pointer transition-all"
                                >
                                  Annuler
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSaveGrade(st.id)}
                                disabled={isSaving || !currentInput.grade}
                                className="flex-1 bg-orange hover:bg-orange/90 text-white font-black text-xs py-2 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                {isSaving ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Envoi...</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{isGraded ? "Mettre à jour" : "Enregistrer"}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALE CAMERA SCANNER POUR LE PROFESSEUR */}
      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => setAttachmentFile(file)}
        title="Prendre une photo du sujet / tableau"
      />

      {/* MODALE : GÉRER LE CORRIGÉ / SOLUTION DU DEVOIR */}
      {solutionModalAssignment && (
        <div className={`fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto ${solutionCameraOpen ? "hidden" : ""}`}>
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider">
                    Corrigé &amp; Solution Officielle
                  </span>
                  <h3 className="text-lg font-black text-navy leading-tight">
                    {solutionModalAssignment.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSolutionModalAssignment(null)}
                className="text-navy/40 hover:text-navy p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSolution} className="space-y-4">
              {/* Document ou Photo du corrigé */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Fichier ou Photo du Corrigé (.pdf, .docx, photo manuscrite)
                </label>

                {solutionFile ? (
                  <div className="bg-teal-50 border border-turquoise/30 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-teal-dark shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-bold text-navy truncate">{solutionFile.name}</div>
                        <div className="text-[10px] text-navy/50">{(solutionFile.size / 1024).toFixed(1)} Ko</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSolutionFile(null)}
                      className="text-navy/40 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : solutionModalAssignment.solutionUrl ? (
                  <div className="bg-blue-vlight/60 border border-navy/10 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-bold text-navy truncate">
                        {solutionModalAssignment.solutionName || "Corrigé_actuel.pdf"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={solutionModalAssignment.solutionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-turquoise hover:underline text-xs font-bold"
                      >
                        Voir
                      </a>
                      <label className="text-xs text-orange font-bold hover:underline cursor-pointer">
                        Remplacer
                        <input
                          type="file"
                          accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                          onChange={(e) => setSolutionFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="border-2 border-dashed border-navy/15 hover:border-turquoise bg-blue-vlight/40 hover:bg-blue-vlight/80 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all">
                      <UploadCloud className="w-5 h-5 text-turquoise" />
                      <span className="text-xs font-bold text-navy">Choisir un fichier</span>
                      <span className="text-[10px] text-navy/40">PDF, Word, Image</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                        onChange={(e) => setSolutionFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setSolutionCameraOpen(true)}
                      className="border-2 border-dashed border-orange/30 hover:border-orange bg-orange/5 hover:bg-orange/10 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all text-orange"
                    >
                      <Camera className="w-5 h-5 text-orange" />
                      <span className="text-xs font-bold">Prendre en photo 📸</span>
                      <span className="text-[10px] text-orange/70">Feuille de corrigé</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Explications écrites / Notes de correction */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Explications &amp; Démarche de résolution (Texte explicatif)
                </label>
                <textarea
                  rows={4}
                  placeholder="Détaillez les étapes de résolution, les pièges à éviter ou les barèmes par question..."
                  value={solutionText}
                  onChange={(e) => setSolutionText(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none resize-none"
                />
              </div>

              {/* Toggle de publication */}
              <div className="bg-amber-50/60 border border-amber-200/60 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-navy flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                    <span>Publier pour les élèves</span>
                  </div>
                  <div className="text-[11px] text-navy/60">
                    {solutionPublished
                      ? "Les élèves peuvent dès maintenant consulter ce corrigé."
                      : "Le corrigé reste masqué aux élèves tant que vous ne cochez pas cette case."}
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={solutionPublished}
                    onChange={(e) => setSolutionPublished(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-navy/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-navy/20 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setSolutionModalAssignment(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingSolution}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {savingSolution ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <span>Enregistrer le corrigé ➔</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE : Modifier un Devoir existant */}
      {editModalAssignment && (
        <div className={`fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto ${editCameraOpen ? "hidden" : ""}`}>
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange/10 text-orange flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange">
                    Modification de devoir
                  </span>
                  <h3 className="text-xl font-black text-navy">Modifier le Devoir</h3>
                </div>
              </div>
              <button
                onClick={() => setEditModalAssignment(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateAssignment} className="space-y-4">
              {/* Étape 1 : Choisir la Classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-navy/70" />
                  <span>1. Classe ciblée</span>
                </label>
                <select
                  value={editSelectedClassId}
                  onChange={(e) => handleEditModalClassChange(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {distinctClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Étape 2 : Choisir la Matière de cette Classe */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-turquoise" />
                  <span>2. Matière</span>
                </label>
                <select
                  value={editSelectedSubjectId}
                  onChange={(e) => setEditSelectedSubjectId(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  {availableSubjectsForEditModal.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Étape 3 (Admin) : Assigner / Réassigner au Professeur */}
              {isSupervisionOnly && allTeachers.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-orange" />
                    <span>3. Enseignant assigné</span>
                  </label>
                  <select
                    value={editSelectedTeacherId}
                    onChange={(e) => setEditSelectedTeacherId(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                  >
                    {allTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        👨‍🏫 {t.firstName} {t.lastName} ({t.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Titre du Devoir
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dissertation : Les figures de style en poésie"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Consignes &amp; Instructions
                </label>
                <textarea
                  rows={3}
                  placeholder="Expliquez les consignes, le barème et les attentes..."
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Date &amp; Heure limite
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Note Maximale
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={editMaxPoints}
                    onChange={(e) => setEditMaxPoints(parseInt(e.target.value) || 20)}
                    className="w-full px-3 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Pièce jointe du sujet */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Document joint / Sujet (PDF, Word, Photo)
                </label>

                {editAttachmentFile ? (
                  <div className="bg-teal-50 border border-turquoise/30 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-teal-dark shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-bold text-navy truncate">{editAttachmentFile.name}</div>
                        <div className="text-[10px] text-navy/50">{(editAttachmentFile.size / 1024).toFixed(1)} Ko</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditAttachmentFile(null)}
                      className="text-navy/40 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 cursor-pointer transition-colors"
                      title="Supprimer ce nouveau fichier"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : editModalAssignment.attachmentUrl && !editRemoveAttachment ? (
                  <div className="bg-blue-vlight/60 border border-navy/10 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-turquoise shrink-0" />
                      <span className="text-xs font-bold text-navy truncate">
                        {editModalAssignment.attachmentName || "Sujet_actuel.pdf"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDocumentViewer(editModalAssignment.attachmentUrl!, editModalAssignment.attachmentName || "Sujet")}
                        className="text-turquoise hover:underline text-xs font-bold cursor-pointer"
                      >
                        Voir
                      </button>
                      <label className="text-xs text-orange font-bold hover:underline cursor-pointer">
                        Remplacer
                        <input
                          type="file"
                          accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                          onChange={(e) => setEditAttachmentFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditRemoveAttachment(true)}
                        className="text-red-500 hover:underline text-xs font-bold cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="border-2 border-dashed border-navy/15 hover:border-turquoise bg-blue-vlight/40 hover:bg-blue-vlight/80 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all">
                      <UploadCloud className="w-4 h-4 text-turquoise" />
                      <span className="text-xs font-bold text-navy">Choisir un fichier</span>
                      <span className="text-[10px] text-navy/40">PDF, Word, Image</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.zip"
                        onChange={(e) => {
                          setEditAttachmentFile(e.target.files?.[0] || null);
                          setEditRemoveAttachment(false);
                        }}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setEditCameraOpen(true)}
                      className="border-2 border-dashed border-orange/30 hover:border-orange bg-orange/5 hover:bg-orange/10 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-all text-orange"
                    >
                      <Camera className="w-4 h-4 text-orange" />
                      <span className="text-xs font-bold">Prendre une photo 📸</span>
                      <span className="text-[10px] text-orange/70">Tableau / Exercice</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setEditModalAssignment(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={editing || editUploadingAttachment || !editTitle.trim()}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {editing || editUploadingAttachment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <span>Enregistrer les modifications ➔</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CAMERA SCANNER POUR LA MODIFICATION DU SUJET */}
      <CameraCaptureModal
        isOpen={editCameraOpen}
        onClose={() => setEditCameraOpen(false)}
        onCapture={(file) => {
          setEditAttachmentFile(file);
          setEditRemoveAttachment(false);
        }}
        title="Prendre une photo du sujet de devoir"
      />

      {/* CAMERA SCANNER POUR LE CORRIGÉ */}
      <CameraCaptureModal
        isOpen={solutionCameraOpen}
        onClose={() => setSolutionCameraOpen(false)}
        onCapture={(file) => setSolutionFile(file)}
        title="Prendre en photo la feuille de corrigé"
      />

      {/* 🖼️ Visionneuse de copies et documents universelle in-app */}
      <UniversalDocumentViewerModal
        document={activeDocumentViewer}
        onClose={() => setActiveDocumentViewer(null)}
      />
    </div>
  );
}
