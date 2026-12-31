"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Search,
  KeyRound,
  ShieldAlert,
  GraduationCap,
  Trash2,
  Copy,
  Check,
  X,
  AlertTriangle,
  RotateCw,
  Sparkles,
  Eye,
  UserCheck,
  BookOpen,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  Play,
  Loader2,
  Award,
  Video,
  Phone,
  Mail,
  Edit2,
  Save,
  FileText,
  ChevronDown,
  Layers,
  Activity,
  ArrowRight,
  MessageSquare,
  Share2,
  Send,
  ExternalLink,
} from "lucide-react";
import { Profile, Role, ROLE_LABEL } from "@/lib/types";
import { useDebounce } from "@/hooks/useDebounce";
import PaginationBar from "@/components/ui/PaginationBar";
import {
  createUserAccount,
  deleteUserAccount,
  resetUserPassword,
  fetchUserProfileDetailsAction,
  createParentAccountWithStudentsAction,
  fetchAllStudentsWithClassesAction,
  fetchAllParentsWithStudentsAction,
  linkSingleParentToStudentAction,
  unlinkParentFromStudentAction,
  updateParentLinkedStudentsAction,
  updateUserProfileAdminAction,
  fetchStudentAttendanceCursorAction,
  fetchStudentGradesCursorAction,
  toggleUserActiveAction,
  sendCredentialsEmailAction,
} from "./actions";
import { generateSchoolEmail } from "@/lib/schoolEmail";
import ReplayPlayer from "@/components/platform/ReplayPlayer";

// Client-side In-Memory LRU Cache pour les Dossiers Utilisateurs (Max 50 entrées, TTL 2 minutes)
const DOSSIER_CACHE_MAX_SIZE = 50;
const DOSSIER_CACHE_TTL_MS = 2 * 60 * 1000;
const dossierLRUCache = new Map<string, { data: any; timestamp: number }>();

function getCachedDossier(userId: string) {
  const entry = dossierLRUCache.get(userId);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > DOSSIER_CACHE_TTL_MS) {
    dossierLRUCache.delete(userId);
    return null;
  }
  // Refresh LRU order
  dossierLRUCache.delete(userId);
  dossierLRUCache.set(userId, entry);
  return entry.data;
}

function setCachedDossier(userId: string, data: any) {
  if (dossierLRUCache.size >= DOSSIER_CACHE_MAX_SIZE) {
    const firstKey = dossierLRUCache.keys().next().value;
    if (firstKey) dossierLRUCache.delete(firstKey);
  }
  dossierLRUCache.set(userId, { data, timestamp: Date.now() });
}

function invalidateCachedDossier(userId: string) {
  dossierLRUCache.delete(userId);
}

interface UsersClientViewProps {
  initialProfiles: Profile[];
  callerRole: Role;
  currentUserId: string;
  isServiceRoleKeyMissing: boolean;
  allClasses?: { id: string; name: string; cycle?: string; level?: string }[];
}

export default function UsersClientView({
  initialProfiles,
  callerRole,
  currentUserId,
  isServiceRoleKeyMissing,
  allClasses = [],
}: UsersClientViewProps) {
  const router = useRouter();

  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  const debouncedSearch = useDebounce(searchTerm, 250);

  // Modale de création
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isEmailAuto, setIsEmailAuto] = useState(true);
  const [formData, setFormData] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: Role;
  }>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    role: "ETUDIANT",
  });

  // État pour association d'élèves à un parent
  const [availableStudents, setAvailableStudents] = useState<
    { id: string; firstName: string | null; lastName: string | null; email?: string; phone?: string; className: string }[]
  >(() =>
    initialProfiles
      .filter((p) => p.role === "ETUDIANT")
      .map((s) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        email: s.email,
        phone: s.phone || "",
        className: "Élève",
      }))
  );
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState("");
  const [loadingStudents, setLoadingStudents] = useState(false);

  // État pour association de parents à un élève
  const [availableParents, setAvailableParents] = useState<
    { id: string; firstName: string | null; lastName: string | null; email?: string; phone?: string; children_count?: number }[]
  >([]);
  const [loadingParents, setLoadingParents] = useState(false);
  const [parentSearchTerm, setParentSearchTerm] = useState("");
  const [showQuickLinkParentModal, setShowQuickLinkParentModal] = useState(false);
  const [linkingParentLoading, setLinkingParentLoading] = useState(false);

  // Charger les élèves avec leurs classes
  const loadStudentsForParent = () => {
    setLoadingStudents(true);
    fetchAllStudentsWithClassesAction().then((res) => {
      if (res.success && res.students && res.students.length > 0) {
        setAvailableStudents(res.students);
      } else {
        const localStudents = profiles
          .filter((p) => p.role === "ETUDIANT")
          .map((s) => ({
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            phone: s.phone || "",
            className: "Élève",
          }));
        if (localStudents.length > 0) {
          setAvailableStudents(localStudents);
        }
      }
      setLoadingStudents(false);
    });
  };

  // Charger la liste des parents disponibles
  const loadParentsList = () => {
    setLoadingParents(true);
    fetchAllParentsWithStudentsAction().then((res) => {
      if (res.success && res.parents) {
        setAvailableParents(res.parents);
      } else {
        const localParents = profiles
          .filter((p) => p.role === "PARENT")
          .map((p) => ({
            id: p.id,
            firstName: p.firstName,
            lastName: p.lastName,
            email: p.email,
            phone: p.phone || "",
            children_count: 0,
          }));
        setAvailableParents(localParents);
      }
      setLoadingParents(false);
    });
  };

  // Précharger les élèves et les parents dès le montage de la page
  useEffect(() => {
    loadStudentsForParent();
    loadParentsList();
  }, []);

  // Modale de confirmation avec mot de passe temporaire & partage
  const [createdUserResult, setCreatedUserResult] = useState<{
    email: string;
    role: Role;
    tempPassword: string;
    firstName: string;
    lastName: string;
    phone?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedFullMessage, setCopiedFullMessage] = useState(false);
  const [sharePersonalEmail, setSharePersonalEmail] = useState("");
  const [shareEmailSending, setShareEmailSending] = useState(false);
  const [shareEmailStatus, setShareEmailStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modale de réinitialisation de mot de passe
  const [resettingUser, setResettingUser] = useState<Profile | null>(null);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  // Modale de suppression
  const [deletingUser, setDeletingUser] = useState<Profile | null>(null);
  const [openingDossierId, setOpeningDossierId] = useState<string | null>(null);
  const [suspendingUser, setSuspendingUser] = useState<Profile | null>(null);
  const [suspendReason, setSuspendReason] = useState("Impayé / Non-paiement");
  const [suspendNote, setSuspendNote] = useState("");
  const [togglingSuspendId, setTogglingSuspendId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Fiche Individuelle de Détails, Modification & Présences
  const [viewingUser, setViewingUser] = useState<Profile | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [userDetailsData, setUserDetailsData] = useState<any | null>(null);
  const [selectedReplayUrl, setSelectedReplayUrl] = useState<string | null>(null);
  const [selectedReplayTitle, setSelectedReplayTitle] = useState<string>("");

  // Onglet actif pour le dossier étudiant (Architecture à 3 onglets découplés)
  const [dossierTab, setDossierTab] = useState<"synthese" | "presences" | "devoirs">("synthese");

  // Lazy Loading & Pagination par curseur (Keyset) pour les présences
  const [loadingAttendanceTab, setLoadingAttendanceTab] = useState(false);
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);
  const [attendanceSessions, setAttendanceSessions] = useState<any[]>([]);
  const [attendanceCursor, setAttendanceCursor] = useState<string | null>(null);
  const [attendanceHasMore, setAttendanceHasMore] = useState<boolean>(false);
  const [loadingMoreAttendance, setLoadingMoreAttendance] = useState<boolean>(false);
  const [attendanceStats, setAttendanceStats] = useState<{
    presenceRate: number;
    attendedSessions: number;
    absentSessions: number;
    totalDeliveredSessions: number;
  } | null>(null);

  // Lazy Loading & Pagination par curseur (Keyset) pour les devoirs & notes
  const [loadingGradesTab, setLoadingGradesTab] = useState(false);
  const [gradesLoaded, setGradesLoaded] = useState(false);
  const [studentGrades, setStudentGrades] = useState<any[]>([]);
  const [gradeCursor, setGradeCursor] = useState<string | null>(null);
  const [gradeHasMore, setGradeHasMore] = useState<boolean>(false);
  const [loadingMoreGrades, setLoadingMoreGrades] = useState<boolean>(false);
  const [gradesStats, setGradesStats] = useState<{
    overallAverage: number | null;
    totalGraded: number;
    totalSubmissions: number;
  } | null>(null);

  // Mode Édition du Profil
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [editFormData, setEditFormData] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    studentIds: string[];
    parentIds: string[];
    classId: string;
  }>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    studentIds: [],
    parentIds: [],
    classId: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);

  const applyDossierData = (profile: Profile, data: any) => {
    setUserDetailsData(data);
    if (data.profile) {
      setEditFormData({
        firstName: data.profile.firstName || profile.firstName || "",
        lastName: data.profile.lastName || profile.lastName || "",
        email: data.profile.email || profile.email || "",
        phone: data.profile.phone || profile.phone || "",
        studentIds: data.parentData?.linkedStudents
          ? data.parentData.linkedStudents.map((s: any) => s.id)
          : [],
        parentIds: data.etudiantData?.linkedParents
          ? data.etudiantData.linkedParents.map((p: any) => p.id)
          : [],
        classId: data.etudiantData?.enrolledClass?.id || "",
      });
    }
  };

  const handleSwitchDossierTab = async (tab: "synthese" | "presences" | "devoirs") => {
    setDossierTab(tab);
    if (!viewingUser || viewingUser.role !== "ETUDIANT") return;

    if (tab === "presences" && !attendanceLoaded) {
      setLoadingAttendanceTab(true);
      const res = await fetchStudentAttendanceCursorAction(viewingUser.id, undefined, 8);
      if (res.success && res.sessions) {
        setAttendanceSessions(res.sessions);
        setAttendanceCursor(res.nextCursor || null);
        setAttendanceHasMore(!!res.hasMore);
        if (res.stats) setAttendanceStats(res.stats);
        setAttendanceLoaded(true);
      }
      setLoadingAttendanceTab(false);
    } else if (tab === "devoirs" && !gradesLoaded) {
      setLoadingGradesTab(true);
      const res = await fetchStudentGradesCursorAction(viewingUser.id, undefined, 8);
      if (res.success && res.grades) {
        setStudentGrades(res.grades);
        setGradeCursor(res.nextCursor || null);
        setGradeHasMore(!!res.hasMore);
        if (res.stats) setGradesStats(res.stats);
        setGradesLoaded(true);
      }
      setLoadingGradesTab(false);
    }
  };

  const handleViewUserDetails = async (profile: Profile) => {
    setViewingUser(profile);
    setIsEditingUser(false);
    setShowQuickLinkParentModal(false);
    setEditError(null);
    setEditSuccess(null);
    setDossierTab("synthese");

    // Reset des états de chargement lazy
    setAttendanceSessions([]);
    setAttendanceCursor(null);
    setAttendanceHasMore(false);
    setAttendanceLoaded(false);
    setAttendanceStats(null);
    setLoadingAttendanceTab(false);

    setStudentGrades([]);
    setGradeCursor(null);
    setGradeHasMore(false);
    setGradesLoaded(false);
    setGradesStats(null);
    setLoadingGradesTab(false);

    loadParentsList();
    loadStudentsForParent();

    setEditFormData({
      firstName: profile.firstName || "",
      lastName: profile.lastName || "",
      email: profile.email || "",
      phone: profile.phone || "",
      studentIds: [],
      parentIds: [],
      classId: "",
    });

    // 1. Vérifier dans le cache mémoire LRU
    const cached = getCachedDossier(profile.id);
    if (cached) {
      applyDossierData(profile, cached);
      setLoadingDetails(false);
      return;
    }

    // 2. Si non présent en cache, charger le profil de base depuis le serveur (ultra-rapide)
    setLoadingDetails(true);
    setUserDetailsData(null);

    const res = await fetchUserProfileDetailsAction(profile.id);
    if (res.success && res.data) {
      setCachedDossier(profile.id, res.data);
      applyDossierData(profile, res.data);
    }
    setLoadingDetails(false);
  };

  // Chargement de plus de séances avec pagination Keyset
  const handleLoadMoreAttendance = async () => {
    if (!viewingUser || !attendanceCursor || loadingMoreAttendance) return;
    setLoadingMoreAttendance(true);
    const res = await fetchStudentAttendanceCursorAction(viewingUser.id, attendanceCursor, 8);
    if (res.success && res.sessions) {
      setAttendanceSessions((prev) => [...prev, ...res.sessions]);
      setAttendanceCursor(res.nextCursor || null);
      setAttendanceHasMore(!!res.hasMore);
    }
    setLoadingMoreAttendance(false);
  };

  // Chargement de plus de devoirs avec pagination Keyset
  const handleLoadMoreGrades = async () => {
    if (!viewingUser || !gradeCursor || loadingMoreGrades) return;
    setLoadingMoreGrades(true);
    const res = await fetchStudentGradesCursorAction(viewingUser.id, gradeCursor, 8);
    if (res.success && res.grades) {
      setStudentGrades((prev) => [...prev, ...res.grades]);
      setGradeCursor(res.nextCursor || null);
      setGradeHasMore(!!res.hasMore);
    }
    setLoadingMoreGrades(false);
  };

  // Liaison rapide directe d'un parent à un élève
  const handleQuickLinkParent = async (parentId: string) => {
    if (!viewingUser) return;
    setLinkingParentLoading(true);
    const res = await linkSingleParentToStudentAction(viewingUser.id, parentId);
    if (res.success) {
      invalidateCachedDossier(viewingUser.id);
      const detailsRes = await fetchUserProfileDetailsAction(viewingUser.id);
      if (detailsRes.success && detailsRes.data) {
        setCachedDossier(viewingUser.id, detailsRes.data);
        setUserDetailsData(detailsRes.data);
        const linked = detailsRes.data.etudiantData?.linkedParents;
        if (linked) {
          setEditFormData((prev) => ({
            ...prev,
            parentIds: linked.map((p: any) => p.id),
          }));
        }
      }
      setShowQuickLinkParentModal(false);
      setEditSuccess("Parent rattaché avec succès à l'élève !");
      setTimeout(() => setEditSuccess(null), 3000);
    } else {
      setEditError(res.error || "Erreur lors du rattachement du parent.");
    }
    setLinkingParentLoading(false);
  };

  // Dissociation rapide directe d'un parent
  const handleUnlinkParent = async (parentId: string) => {
    if (!viewingUser) return;
    if (!confirm("Voulez-vous vraiment détacher ce parent de cet élève ?")) return;
    const res = await unlinkParentFromStudentAction(viewingUser.id, parentId);
    if (res.success) {
      invalidateCachedDossier(viewingUser.id);
      const detailsRes = await fetchUserProfileDetailsAction(viewingUser.id);
      if (detailsRes.success && detailsRes.data) {
        setCachedDossier(viewingUser.id, detailsRes.data);
        setUserDetailsData(detailsRes.data);
        const linked = detailsRes.data.etudiantData?.linkedParents;
        if (linked) {
          setEditFormData((prev) => ({
            ...prev,
            parentIds: linked.map((p: any) => p.id),
          }));
        }
      }
      setEditSuccess("Parent détaché avec succès !");
      setTimeout(() => setEditSuccess(null), 3000);
    } else {
      setEditError(res.error || "Erreur lors de la dissociation.");
    }
  };

  // Filtrage des utilisateurs avec recherche debouncée et tri prioritaire (Compte connecté & Admins en tête)
  const filteredProfiles = profiles
    .filter((p) => {
      const fullName = `${p.firstName || ""} ${p.lastName || ""}`.toLowerCase();
      const email = (p.email || "").toLowerCase();
      const phone = (p.phone || "").toLowerCase();
      const q = debouncedSearch.trim().toLowerCase();

      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        email.includes(q) ||
        phone.includes(q);

      const matchesRole =
        selectedRoleFilter === "all"
          ? true
          : selectedRoleFilter === "admins"
          ? p.role === "ADMIN" || p.role === "VIE_SCOLAIRE" || p.role === "DIRECTION" || p.role === "SUPER_ADMIN"
          : p.role === selectedRoleFilter;

      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      // 1. Toujours afficher son propre compte connecté (Vous) tout en haut de la liste
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;

      // 2. Tri chronologique décroissant (les derniers utilisateurs créés apparaissent en premier)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  // Pagination intelligente
  const totalPages = Math.max(1, Math.ceil(filteredProfiles.length / PAGE_SIZE));
  const paginatedProfiles = filteredProfiles.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Réinitialiser la page sur changement de filtre ou recherche
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedRoleFilter]);

  // Compteurs
  const countSuperAdmins = profiles.filter((p) => p.role === "SUPER_ADMIN" || p.role === "DIRECTION").length;
  const countAdmins = profiles.filter((p) => p.role === "ADMIN" || p.role === "VIE_SCOLAIRE").length;
  const countProfs = profiles.filter((p) => p.role === "PROF").length;
  const countStudents = profiles.filter((p) => p.role === "ETUDIANT").length;
  const countParents = profiles.filter((p) => p.role === "PARENT").length;

  const openCreateModal = (presetRole?: Role) => {
    const roleToUse: Role =
      presetRole ||
      (selectedRoleFilter === "PARENT"
        ? "PARENT"
        : selectedRoleFilter === "PROF"
        ? "PROF"
        : "ETUDIANT");
    setIsEmailAuto(true);
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      role: roleToUse,
    });
    setSelectedStudentIds([]);
    setCreateError(null);
    setCreateModalOpen(true);
    if (roleToUse === "PARENT") {
      loadStudentsForParent();
    }
  };

  const existingEmails = profiles.map((p) => p.email).filter((e): e is string => Boolean(e));

  const handleFirstNameChange = (val: string) => {
    const newFirst = val;
    const generated = isEmailAuto ? generateSchoolEmail(newFirst, formData.lastName, existingEmails) : formData.email;
    setFormData((prev) => ({
      ...prev,
      firstName: newFirst,
      email: isEmailAuto ? generated : prev.email,
    }));
  };

  const handleLastNameChange = (val: string) => {
    const newLast = val;
    const generated = isEmailAuto ? generateSchoolEmail(formData.firstName, newLast, existingEmails) : formData.email;
    setFormData((prev) => ({
      ...prev,
      lastName: newLast,
      email: isEmailAuto ? generated : prev.email,
    }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    const finalEmail = (formData.email?.trim() || generateSchoolEmail(formData.firstName, formData.lastName, existingEmails)).toLowerCase();

    let res;
    if (formData.role === "PARENT") {
      res = await createParentAccountWithStudentsAction({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: finalEmail,
        phone: formData.phone,
        studentIds: selectedStudentIds,
      });

      if (!res.success) {
        setCreateError(res.error || "Une erreur est survenue lors de la création du compte parent.");
        setCreating(false);
        return;
      }

      if (res.user) {
        setCreatedUserResult({
          email: res.user.email,
          role: res.user.role,
          tempPassword: res.user.tempPassword,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          phone: formData.phone?.trim() || undefined,
        });

        setProfiles([
          {
            id: res.user.id,
            email: res.user.email,
            phone: formData.phone,
            firstName: formData.firstName,
            lastName: formData.lastName,
            role: "PARENT",
            avatarUrl: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...profiles,
        ]);

        setCreateModalOpen(false);
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
          role: "ETUDIANT",
        });
        setSelectedStudentIds([]);
        setCreating(false);
        return;
      }
    } else {
      res = await createUserAccount({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: finalEmail,
        phone: formData.phone,
        role: formData.role,
      });

      if (!res.success) {
        setCreateError(res.error || "Une erreur est survenue.");
        setCreating(false);
        return;
      }

      if (res.data) {
        setCreatedUserResult({
          email: res.data.email,
          role: res.data.role,
          tempPassword: res.data.tempPassword,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          phone: formData.phone?.trim() || undefined,
        });

        // Mettre à jour l'état local
        setProfiles([
          {
            id: res.data.id,
            email: res.data.email,
            phone: formData.phone,
            firstName: formData.firstName,
            lastName: formData.lastName,
            role: formData.role,
            avatarUrl: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...profiles,
        ]);

        setCreateModalOpen(false);
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
          role: "ETUDIANT",
        });
      }
    }

    setCreating(false);
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingUser) return;
    setEditSaving(true);
    setEditError(null);

    const res = await updateUserProfileAdminAction({
      userId: viewingUser.id,
      firstName: editFormData.firstName,
      lastName: editFormData.lastName,
      email: editFormData.email,
      phone: editFormData.phone,
      classId: viewingUser.role === "ETUDIANT" ? editFormData.classId : undefined,
      parentIds: viewingUser.role === "ETUDIANT" ? editFormData.parentIds : undefined,
      studentIds: viewingUser.role === "PARENT" ? editFormData.studentIds : undefined,
    });

    if (!res.success) {
      setEditError(res.error || "Erreur lors de la mise à jour des coordonnées.");
      setEditSaving(false);
      return;
    }

    // Mettre à jour l'état local des profils
    const updatedProfile: Profile = {
      ...viewingUser,
      firstName: editFormData.firstName,
      lastName: editFormData.lastName,
      email: editFormData.email,
      phone: editFormData.phone,
    };

    setProfiles((prev) =>
      prev.map((p) => (p.id === viewingUser.id ? updatedProfile : p))
    );

    setViewingUser(updatedProfile);

    // Invalider et actualiser le cache local
    invalidateCachedDossier(viewingUser.id);

    // Rafraîchir les données de la fiche
    const detailsRes = await fetchUserProfileDetailsAction(viewingUser.id);
    if (detailsRes.success && detailsRes.data) {
      setCachedDossier(viewingUser.id, detailsRes.data);
      setUserDetailsData(detailsRes.data);
    }

    setIsEditingUser(false);
    setEditSaving(false);
    setEditSuccess("Coordonnées et profil mis à jour avec succès !");
    setTimeout(() => setEditSuccess(null), 4000);
  };

  const handleConfirmReset = async () => {
    if (!resettingUser) return;
    setResetLoading(true);

    const res = await resetUserPassword(resettingUser.id);
    if (res.success && res.tempPassword) {
      setResetResult(res.tempPassword);
    } else {
      alert(`Erreur: ${res.error || "Impossible de réinitialiser le mot de passe."}`);
      setResettingUser(null);
    }
    setResetLoading(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);

    const res = await deleteUserAccount(deletingUser.id);
    if (res.success) {
      invalidateCachedDossier(deletingUser.id);
      setProfiles(profiles.filter((p) => p.id !== deletingUser.id));
      setDeletingUser(null);
    } else {
      alert(`Erreur: ${res.error || "Impossible de supprimer l'utilisateur."}`);
    }
    setDeleteLoading(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getRoleBadgeStyle = (role: Role) => {
    switch (role) {
      case "SUPER_ADMIN":
      case "DIRECTION":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "ADMIN":
      case "VIE_SCOLAIRE":
        return "bg-orange/15 text-orange border-orange/30";
      case "PROF":
        return "bg-turquoise/15 text-teal-dark border-turquoise/30";
      case "PARENT":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "ETUDIANT":
      default:
        return "bg-sky-100 text-sky-800 border-sky-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange/10 text-orange text-xs font-bold uppercase tracking-wider mb-2">
            <Users className="w-3.5 h-3.5" />
            Gestion des Utilisateurs
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Comptes &amp; Effectifs Scolaires
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Créez des comptes pour les professeurs, élèves et parents et consultez leurs fiches individuelles.
          </p>
        </div>

        <button
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-orange hover:bg-orange/90 text-white font-bold text-sm shadow-lg shadow-orange/20 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-5 h-5" />
          Créer un utilisateur
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-4 border border-navy/5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Role Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0">
            <button
              onClick={() => setSelectedRoleFilter("all")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedRoleFilter === "all"
                  ? "bg-navy text-white shadow-sm"
                  : "bg-blue-vlight text-navy/70 hover:bg-navy/5"
              }`}
            >
              Tous ({profiles.length})
            </button>
            <button
              onClick={() => setSelectedRoleFilter("PROF")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedRoleFilter === "PROF"
                  ? "bg-teal-dark text-white shadow-sm"
                  : "bg-blue-vlight text-navy/70 hover:bg-navy/5"
              }`}
            >
              Professeurs ({countProfs})
            </button>
            <button
              onClick={() => setSelectedRoleFilter("ETUDIANT")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedRoleFilter === "ETUDIANT"
                  ? "bg-sky-600 text-white shadow-sm"
                  : "bg-blue-vlight text-navy/70 hover:bg-navy/5"
              }`}
            >
              Étudiants ({countStudents})
            </button>
            <button
              onClick={() => setSelectedRoleFilter("PARENT")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedRoleFilter === "PARENT"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-blue-vlight text-navy/70 hover:bg-navy/5"
              }`}
            >
              Parents ({countParents})
            </button>
            <button
              onClick={() => setSelectedRoleFilter("admins")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedRoleFilter === "admins"
                  ? "bg-purple-600 text-white shadow-sm"
                  : "bg-blue-vlight text-navy/70 hover:bg-navy/5"
              }`}
            >
              Admins ({countSuperAdmins + countAdmins})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-navy/40 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par nom ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise focus:bg-white outline-none"
            />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-navy/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-vlight/60 border-b border-navy/5 text-[11px] font-black uppercase tracking-wider text-navy/50">
                <th className="py-4 px-6">Utilisateur</th>
                <th className="py-4 px-6">Rôle</th>
                <th className="py-4 px-6">Statut</th>
                <th className="py-4 px-6">Date de création</th>
                <th className="py-4 px-6 text-right">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5 text-sm font-medium text-navy">
              {filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-navy/40 text-sm">
                    Aucun utilisateur trouvé.
                  </td>
                </tr>
              ) : (
                paginatedProfiles.map((p) => {
                  const fullName = `${p.firstName || ""} ${p.lastName || ""}`.trim() || "Sans nom";
                  const initials =
                    p.firstName && p.lastName
                      ? `${p.firstName[0]}${p.lastName[0]}`.toUpperCase()
                      : fullName.slice(0, 2).toUpperCase();

                  const isSelf = p.id === currentUserId;

                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        if (!isSelf && !openingDossierId) {
                          setOpeningDossierId(p.id);
                          router.push(`/admin/utilisateurs/${p.id}`);
                        }
                      }}
                      className={`transition-colors ${
                        isSelf
                          ? "bg-amber-50/75 hover:bg-amber-50 border-l-4 border-l-amber-500 cursor-default"
                          : "hover:bg-blue-vlight/40 cursor-pointer"
                      }`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl font-black flex items-center justify-center text-xs shadow-sm shrink-0 text-white ${
                              isSelf
                                ? "bg-gradient-to-br from-amber-500 to-orange"
                                : "bg-gradient-to-br from-turquoise to-teal-dark"
                            }`}
                          >
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-navy flex items-center gap-2">
                              {fullName}
                              {isSelf && (
                                <span className="bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                                  Vous
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-navy/50">{p.email || "Email masqué"}</div>
                            {p.phone && (
                              <div className="text-[11px] text-teal-dark font-medium flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-orange shrink-0" />
                                <span>{p.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full border ${getRoleBadgeStyle(
                            p.role
                          )}`}
                        >
                          {ROLE_LABEL[p.role]}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full border ${
                            p.isActive !== false
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              p.isActive !== false ? "bg-emerald-500" : "bg-red-500"
                            }`}
                          />
                          {p.isActive !== false ? "Actif" : "Suspendu"}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-navy/50">
                        {new Date(p.createdAt).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {isSelf ? (
                            <span className="text-[11px] font-bold text-amber-700/80 italic">
                              Votre compte
                            </span>
                          ) : (
                            <button
                              disabled={openingDossierId === p.id}
                              onClick={() => {
                                setOpeningDossierId(p.id);
                                router.push(`/admin/utilisateurs/${p.id}`);
                              }}
                              title="Ouvrir la fiche complète (profil, mot de passe, présences, notes)"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-turquoise/10 hover:bg-turquoise/20 disabled:opacity-75 text-teal-dark font-bold text-xs transition-colors cursor-pointer border border-turquoise/20"
                            >
                              {openingDossierId === p.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 text-teal-dark animate-spin" />
                                  <span className="hidden sm:inline">Chargement...</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5 text-teal-dark" />
                                  <span className="hidden sm:inline">Dossier</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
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
          totalItems={filteredProfiles.length}
          itemsPerPage={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemName="utilisateurs"
        />
      </div>

      {/* MODALE : Suspension / Désactivation avec motif */}
      {suspendingUser && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-navy">Suspendre / Désactiver le compte</h3>
              <p className="text-xs text-navy/60">
                Motif de désactivation pour{" "}
                <strong>
                  {`${suspendingUser.firstName || ""} ${suspendingUser.lastName || ""}`.trim()}
                </strong>{" "}
                :
              </p>
            </div>
            <div className="space-y-3">
              <select
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              >
                <option value="Impayé / Non-paiement">Impayé / Non-paiement</option>
                <option value="Dossier administratif incomplet">Dossier administratif incomplet</option>
                <option value="Sanction disciplinaire">Sanction disciplinaire</option>
                <option value="Départ / Fin d'inscription">Départ / Fin d&apos;inscription</option>
                <option value="Demande de l'élève / parent">Demande de l&apos;élève / parent</option>
                <option value="Autre motif">Autre motif</option>
              </select>
              <textarea
                rows={2}
                value={suspendNote}
                onChange={(e) => setSuspendNote(e.target.value)}
                placeholder="Note complémentaire (optionnel)..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendingUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={togglingSuspendId === suspendingUser.id}
                onClick={async () => {
                  const fullReason = suspendNote.trim()
                    ? `${suspendReason} — ${suspendNote.trim()}`
                    : suspendReason;
                  setTogglingSuspendId(suspendingUser.id);
                  const res = await toggleUserActiveAction(suspendingUser.id, false, fullReason);
                  setTogglingSuspendId(null);
                  if (res.success) {
                    setProfiles((prev) =>
                      prev.map((u) =>
                        u.id === suspendingUser.id ? { ...u, isActive: false } : u
                      )
                    );
                    setSuspendingUser(null);
                    setSuspendNote("");
                  } else {
                    alert(res.error || "Impossible de suspendre ce compte.");
                  }
                }}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {togglingSuspendId === suspendingUser.id ? "Suspension..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 1 : Création d'Utilisateur */}
      {createModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange/10 text-orange flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-navy">Créer un Utilisateur</h3>
                  <p className="text-xs text-navy/60">Génération automatique du mot de passe</p>
                </div>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 font-medium">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => handleFirstNameChange(e.target.value)}
                    placeholder="Ex: Souhaib"
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                    Nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => handleLastNameChange(e.target.value)}
                    placeholder="Ex: Belmaksene"
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Adresse email générée automatiquement */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-navy uppercase flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-orange" />
                    <span>Adresse Email de Connexion</span>
                  </label>
                  {isEmailAuto ? (
                    <span className="text-[10px] font-black uppercase text-teal-dark bg-teal-50 px-2 py-0.5 rounded-md border border-turquoise/20 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-turquoise" />
                      Généré automatiquement
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsEmailAuto(true);
                        setFormData((prev) => ({
                          ...prev,
                          email: generateSchoolEmail(prev.firstName, prev.lastName, existingEmails),
                        }));
                      }}
                      className="text-[10px] font-bold text-orange hover:underline cursor-pointer"
                    >
                      🔄 Rétablir email automatique
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={formData.email || (isEmailAuto ? generateSchoolEmail(formData.firstName, formData.lastName, existingEmails) : "")}
                    onChange={(e) => {
                      setIsEmailAuto(false);
                      setFormData({ ...formData, email: e.target.value });
                    }}
                    placeholder="s.belmaksene@ecole-ai.dz"
                    className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-mono font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
                  />
                </div>
                <p className="text-[11px] text-navy/50">
                  {isEmailAuto
                    ? "Format officiel automatique : première lettre du prénom + nom + @ecole-ai.dz"
                    : "Email personnalisé saisi manuellement."}
                </p>
              </div>

              {/* Numéro de téléphone */}
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-navy/50" />
                  <span>Téléphone (Optionnel — utile pour WhatsApp / SMS)</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Ex: +33 6 12 34 56 78 ou 0612345678"
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-medium text-navy focus:border-turquoise focus:bg-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1.5">
                  Rôle de l&apos;utilisateur
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => {
                    const newRole = e.target.value as Role;
                    setFormData({ ...formData, role: newRole });
                    if (newRole === "PARENT") loadStudentsForParent();
                  }}
                  className="w-full px-4 py-3 bg-blue-vlight/60 border border-navy/10 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none cursor-pointer"
                >
                  <option value="ETUDIANT">Élève / Étudiant</option>
                  <option value="PROF">Enseignant / Professeur</option>
                  <option value="PARENT">Parent d&apos;élève (Suivi multi-enfants)</option>
                  {(callerRole === "SUPER_ADMIN" || callerRole === "DIRECTION") && (
                    <>
                      <option value="ADMIN">Administrateur (Scolarité)</option>
                      <option value="VIE_SCOLAIRE">Vie Scolaire</option>
                      <option value="DIRECTION">Direction Générale</option>
                      <option value="SUPER_ADMIN">Super Administrateur</option>
                    </>
                  )}
                </select>
              </div>

              {/* Sélection multi-élèves pour compte Parent */}
              {formData.role === "PARENT" && (
                <div className="space-y-2 bg-emerald-50/50 border border-emerald-200/60 p-4 rounded-2xl animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-emerald-900 uppercase flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      Associer les enfants (Élèves)
                    </label>
                    <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      {selectedStudentIds.length} enfant(s) sélectionné(s)
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-950/70">
                    Cochez les élèves dont ce parent pourra suivre la scolarité, les présences et les notes :
                  </p>

                  {/* Recherche d'élève */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-navy/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filtrer un élève par nom ou classe..."
                      value={studentSearchTerm}
                      onChange={(e) => setStudentSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-white border border-emerald-200 rounded-xl text-xs text-navy focus:outline-none"
                    />
                  </div>

                  {/* Liste des élèves avec cases à cocher */}
                  <div className="max-h-44 overflow-y-auto divide-y divide-emerald-100 bg-white rounded-xl border border-emerald-200/80 p-1">
                    {loadingStudents ? (
                      <div className="p-4 text-center text-xs text-navy/40 flex items-center justify-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                        <span>Chargement des élèves...</span>
                      </div>
                    ) : availableStudents.length === 0 ? (
                      <div className="p-4 text-center text-xs text-navy/50 space-y-2">
                        <p>Aucun élève trouvé.</p>
                        <button
                          type="button"
                          onClick={() => loadStudentsForParent()}
                          className="px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          Recharger la liste des élèves
                        </button>
                      </div>
                    ) : (
                      availableStudents
                        .filter((s) =>
                          `${s.firstName || ""} ${s.lastName || ""} ${s.className || ""}`
                            .toLowerCase()
                            .includes(studentSearchTerm.toLowerCase())
                        )
                        .map((s) => {
                          const isSelected = selectedStudentIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                                isSelected ? "bg-emerald-50" : "hover:bg-navy/5"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {
                                    if (isSelected) {
                                      setSelectedStudentIds(selectedStudentIds.filter((id) => id !== s.id));
                                    } else {
                                      setSelectedStudentIds([...selectedStudentIds, s.id]);
                                    }
                                  }}
                                  className="rounded text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className="text-xs font-bold text-navy truncate">
                                  {s.firstName} {s.lastName}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-teal-dark bg-teal-50 px-2 py-0.5 rounded-full shrink-0">
                                {s.className}
                              </span>
                            </label>
                          );
                        })
                    )}
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-navy/5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-orange/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {creating ? "Création en cours..." : "Créer le compte"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE 2 : Identifiants générés & Partage en 1 Clic (WhatsApp, Email Mailtrap, SMS, Copie) */}
      {createdUserResult && (() => {
        const roleName = ROLE_LABEL[createdUserResult.role] || createdUserResult.role;
        const loginUrl =
          typeof window !== "undefined"
            ? `${window.location.origin}/login`
            : "http://localhost:3005/login";
        const fullMessage = `Bonjour ${createdUserResult.firstName} ${createdUserResult.lastName},\n\nVoici vos identifiants d'accès à la plateforme École SoutienPlus (${roleName}) :\n\nLien de connexion : ${loginUrl}\nIdentifiant / Email : ${createdUserResult.email}\nMot de passe temporaire : ${createdUserResult.tempPassword}\n\nMerci de vous connecter pour activer votre compte et modifier votre mot de passe.\n— École SoutienPlus`;

        const cleanPhone = (createdUserResult.phone || "").replace(/[^0-9+]/g, "").replace(/^0/, "+213");
        const whatsappPhone = cleanPhone.replace(/[^0-9]/g, "");
        const whatsappUrl = whatsappPhone
          ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(fullMessage)}`
          : `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;

        const smsUrl = cleanPhone
          ? `sms:${cleanPhone}?body=${encodeURIComponent(fullMessage)}`
          : `sms:?body=${encodeURIComponent(fullMessage)}`;

        const handleSendEmailSmtp = async () => {
          const target = sharePersonalEmail.trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
            setShareEmailStatus({
              ok: false,
              msg: "Veuillez saisir une adresse email personnelle valide (ex: nom@gmail.com).",
            });
            return;
          }
          setShareEmailSending(true);
          setShareEmailStatus(null);
          const res = await sendCredentialsEmailAction({
            toEmail: target,
            fullName: `${createdUserResult.firstName} ${createdUserResult.lastName}`.trim(),
            roleName,
            loginEmail: createdUserResult.email,
            tempPassword: createdUserResult.tempPassword,
            loginUrl,
          });
          setShareEmailSending(false);
          if (res.success) {
            setShareEmailStatus({
              ok: true,
              msg: `Email envoyé avec succès à ${res.toEmail} (Mailtrap SMTP) !`,
            });
          } else {
            setShareEmailStatus({
              ok: false,
              msg: res.error || "Échec de l'envoi de l'email.",
            });
          }
        };

        return (
          <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/5 space-y-6 text-center my-auto">
              <div className="w-16 h-16 rounded-3xl bg-teal-50 text-turquoise flex items-center justify-center mx-auto shadow-sm">
                <KeyRound className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-teal-50 text-teal-dark px-3 py-1 rounded-full border border-turquoise/20 inline-block mb-2">
                  {roleName}
                </span>
                <h3 className="text-xl font-black text-navy">Compte créé avec succès !</h3>
                <p className="text-xs text-navy/60 mt-1">
                  Les identifiants pour <span className="font-bold text-navy">{createdUserResult.firstName} {createdUserResult.lastName}</span> ont été générés.
                </p>
              </div>

              {/* Bloc Identifiants */}
              <div className="p-4 bg-blue-vlight/60 rounded-2xl border border-navy/10 text-left space-y-3">
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase text-navy/50">Adresse Email / Identifiant</div>
                  <div className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-navy/10">
                    <span className="font-mono font-bold text-xs text-navy select-all">
                      {createdUserResult.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdUserResult.email)}
                      className="p-1 rounded-lg hover:bg-navy/5 text-navy/60 hover:text-turquoise transition-colors cursor-pointer"
                      title="Copier l'email"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase text-navy/50">Mot de passe temporaire</div>
                  <div className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-navy/10">
                    <span className="font-mono font-black text-sm text-navy tracking-wider select-all">
                      {createdUserResult.tempPassword}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdUserResult.tempPassword)}
                      className="p-1 rounded-lg hover:bg-navy/5 text-navy/60 hover:text-turquoise transition-colors cursor-pointer"
                      title="Copier le mot de passe"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Boutons d'Action & Partage Direct */}
              <div className="space-y-2.5 pt-1">
                {/* 1. Copier tout le message */}
                <button
                  type="button"
                  onClick={() => {
                    copyToClipboard(fullMessage);
                    setCopiedFullMessage(true);
                    setTimeout(() => setCopiedFullMessage(false), 3000);
                  }}
                  className="w-full bg-navy hover:bg-navy/90 text-white font-bold text-xs py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  {copiedFullMessage ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Message complet copié dans le presse-papier !</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>📋 Copier les identifiants complets</span>
                    </>
                  )}
                </button>

                {/* 2. Envoi direct par Email (Mailtrap SMTP vers email personnel fourni à l'école) */}
                <div className="p-3 bg-sky-50/70 border border-sky-200/70 rounded-xl text-left space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-sky-900">
                    Envoyer par Email (adresse personnelle fournie par l&apos;élève / parent)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={sharePersonalEmail}
                      onChange={(e) => {
                        setSharePersonalEmail(e.target.value);
                        if (shareEmailStatus) setShareEmailStatus(null);
                      }}
                      placeholder="ex: souhaib@gmail.com"
                      className="flex-1 min-w-0 bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-medium text-navy outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={handleSendEmailSmtp}
                      disabled={shareEmailSending}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs shadow-2xs transition-all cursor-pointer shrink-0"
                    >
                      {shareEmailSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Mail className="w-3.5 h-3.5" />
                      )}
                      <span>Envoyer</span>
                    </button>
                  </div>
                  {shareEmailStatus && (
                    <p
                      className={`text-[11px] font-semibold ${
                        shareEmailStatus.ok ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {shareEmailStatus.ok ? "✓ " : "⚠ "}
                      {shareEmailStatus.msg}
                    </p>
                  )}
                </div>

                {/* 3. Envois directs WhatsApp / SMS */}
                <div className="grid grid-cols-2 gap-2">
                  {/* WhatsApp */}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all cursor-pointer"
                    title="Envoyer directement par WhatsApp"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>

                  {/* SMS */}
                  <a
                    href={smsUrl}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs shadow-2xs transition-all cursor-pointer"
                    title="Envoyer par SMS"
                  >
                    <Phone className="w-4 h-4" />
                    <span>SMS</span>
                  </a>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCreatedUserResult(null);
                  setCopiedFullMessage(false);
                  setSharePersonalEmail("");
                  setShareEmailStatus(null);
                }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-navy font-bold text-xs py-3 rounded-xl transition-colors cursor-pointer"
              >
                Fermer la fenêtre
              </button>
            </div>
          </div>
        );
      })()}

      {/* MODALE 3 : Réinitialisation de Mot de Passe */}
      {resettingUser && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange/10 text-orange flex items-center justify-center">
                  <RotateCw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-navy">Réinitialiser le mot de passe</h3>
                  <p className="text-xs text-navy/60">
                    {resettingUser.firstName} {resettingUser.lastName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setResettingUser(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetResult ? (
              <div className="space-y-4">
                <div className="p-4 bg-teal-50 border border-turquoise/30 rounded-2xl text-xs text-teal-dark space-y-2">
                  <div className="font-bold">Nouveau mot de passe généré :</div>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-turquoise/20">
                    <span className="font-mono font-black text-sm text-navy">{resetResult}</span>
                    <button
                      onClick={() => copyToClipboard(resetResult)}
                      className="p-1.5 rounded-lg hover:bg-navy/5 text-navy/60 hover:text-turquoise cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4 text-teal-dark" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setResettingUser(null)}
                  className="w-full bg-navy text-white font-bold text-xs py-3 rounded-xl"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-navy/70 leading-relaxed">
                  Êtes-vous sûr de vouloir générer un nouveau mot de passe temporaire pour ce compte ? L&apos;ancien mot de passe deviendra immédiatement invalide.
                </p>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => setResettingUser(null)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleConfirmReset}
                    disabled={resetLoading}
                    className="bg-orange text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm hover:bg-orange/90"
                  >
                    {resetLoading ? "Génération..." : "Générer le mot de passe"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALE 4 : Confirmation de Suppression */}
      {deletingUser && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-navy/5 space-y-6 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-xl font-black text-navy">Supprimer l&apos;utilisateur ?</h3>
              <p className="text-xs text-navy/60 mt-1">
                Êtes-vous sûr de vouloir supprimer le compte de{" "}
                <span className="font-bold text-navy">
                  {deletingUser.firstName} {deletingUser.lastName}
                </span>{" "}
                ({deletingUser.email || "compte"}) ? Cette action est irréversible.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setDeletingUser(null)}
                className="px-5 py-3 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md shadow-red-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {deleteLoading ? "Suppression..." : "Confirmer la suppression"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 5 : DOSSIER INDIVIDUEL COMPLET & HISTORIQUE DES PRÉSENCES */}
      {viewingUser && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl border border-navy/5 space-y-6 max-h-[90vh] overflow-y-auto my-auto">
            {/* Header de la Fiche */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-navy/5 gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-turquoise to-teal-dark text-white font-black flex items-center justify-center text-sm shadow-sm shrink-0">
                  {viewingUser.firstName?.[0]}
                  {viewingUser.lastName?.[0]}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-black text-navy truncate">
                      {viewingUser.firstName} {viewingUser.lastName}
                    </h3>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${getRoleBadgeStyle(
                        viewingUser.role
                      )}`}
                    >
                      {ROLE_LABEL[viewingUser.role]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-navy/60 font-medium flex-wrap mt-1">
                    {viewingUser.email && (
                      <a
                        href={`mailto:${viewingUser.email}`}
                        className="inline-flex items-center gap-1.5 text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200/60 px-2.5 py-0.5 rounded-lg font-bold transition-colors"
                        title="Envoyer un email"
                      >
                        <Mail className="w-3 h-3 text-sky-600 shrink-0" />
                        <span className="truncate max-w-[200px]">{viewingUser.email}</span>
                      </a>
                    )}
                    {(viewingUser.phone || userDetailsData?.profile?.phone) && (
                      <a
                        href={`tel:${viewingUser.phone || userDetailsData?.profile?.phone}`}
                        className="inline-flex items-center gap-1.5 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-2.5 py-0.5 rounded-lg font-bold transition-colors"
                        title="Appeler le numéro"
                      >
                        <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{viewingUser.phone || userDetailsData?.profile?.phone}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-nowrap">
                <button
                  type="button"
                  onClick={() => {
                    if (!isEditingUser) {
                      loadStudentsForParent();
                    }
                    setIsEditingUser(!isEditingUser);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    isEditingUser
                      ? "bg-navy/10 text-navy hover:bg-navy/20"
                      : "bg-orange/10 text-orange hover:bg-orange/20 border border-orange/20"
                  }`}
                >
                  <Edit2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{isEditingUser ? "Fermer l'édition" : "Modifier / Coordonnées"}</span>
                  <span className="sm:hidden">{isEditingUser ? "Fermer" : "Modifier"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setViewingUser(null);
                    setIsEditingUser(false);
                  }}
                  className="text-navy/40 hover:text-navy hover:bg-navy/5 p-2 rounded-xl transition-colors cursor-pointer shrink-0 ml-1"
                  title="Fermer le dossier"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Feedback de succès / erreur d'édition */}
            {editSuccess && (
              <div className="p-3 bg-teal-50 border border-turquoise/30 rounded-2xl text-xs font-bold text-teal-dark flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-turquoise shrink-0" />
                <span>{editSuccess}</span>
              </div>
            )}
            {editError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs font-bold text-red-700 flex items-center gap-2 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            {/* FORMULAIRE D'ÉDITION DU PROFIL ET DU NUMÉRO DE TÉLÉPHONE */}
            {isEditingUser && (
              <form onSubmit={handleSaveUserEdit} className="p-5 bg-orange/5 border border-orange/20 rounded-3xl space-y-4 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-orange-dark flex items-center gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" />
                    Modifier les Coordonnées &amp; Informations du Compte
                  </h4>
                  <span className="text-[10px] text-navy/50 font-bold">Mise à jour directe</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-navy uppercase mb-1">Prénom</label>
                    <input
                      type="text"
                      required
                      value={editFormData.firstName}
                      onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-navy/10 rounded-xl text-xs font-bold text-navy focus:outline-none focus:border-turquoise"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy uppercase mb-1">Nom</label>
                    <input
                      type="text"
                      required
                      value={editFormData.lastName}
                      onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-navy/10 rounded-xl text-xs font-bold text-navy focus:outline-none focus:border-turquoise"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-navy uppercase mb-1">Adresse Email</label>
                    <input
                      type="email"
                      required
                      value={editFormData.email}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-navy/10 rounded-xl text-xs font-bold text-navy focus:outline-none focus:border-turquoise"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy uppercase mb-1 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-orange" />
                      Numéro de Téléphone
                    </label>
                    <input
                      type="tel"
                      value={editFormData.phone}
                      onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                      placeholder="Ex: +33 6 12 34 56 78"
                      className="w-full px-3.5 py-2.5 bg-white border border-navy/10 rounded-xl text-xs font-bold text-navy focus:outline-none focus:border-turquoise"
                    />
                  </div>
                </div>

                {/* Si Étudiant : Modifier / Assigner la classe et les parents */}
                {viewingUser.role === "ETUDIANT" && (
                  <>
                    <div className="space-y-1.5 bg-blue-vlight/40 p-3.5 rounded-2xl border border-navy/10">
                      <label className="text-xs font-bold text-navy uppercase flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-teal-dark" />
                        Classe assignée à l&apos;élève
                      </label>
                      <select
                        value={editFormData.classId}
                        onChange={(e) => setEditFormData({ ...editFormData, classId: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-navy/10 rounded-xl text-xs font-bold text-navy focus:outline-none focus:border-turquoise cursor-pointer"
                      >
                        <option value="">-- Aucune classe (Non assigné) --</option>
                        {allClasses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.cycle ? `(${c.cycle})` : ""}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-navy/50">
                        L&apos;élève sera automatiquement inscrit aux cours, directs et devoirs de cette classe.
                      </p>
                    </div>

                    {/* Sélection des parents rattachés à cet élève */}
                    <div className="space-y-2 bg-white/90 p-3.5 rounded-2xl border border-emerald-200">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-emerald-950 uppercase flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-600" />
                          Parents &amp; Responsables Légaux rattachés
                        </label>
                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          {editFormData.parentIds.length} sélectionné(s)
                        </span>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-navy/40 absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          placeholder="Rechercher par nom, tél ou email..."
                          value={parentSearchTerm}
                          onChange={(e) => setParentSearchTerm(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-emerald-50/50 border border-emerald-100 rounded-xl text-xs text-navy focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div className="max-h-36 overflow-y-auto divide-y divide-emerald-50 bg-white rounded-xl border border-emerald-100 p-1">
                        {loadingParents ? (
                          <div className="p-3 text-center text-xs text-navy/40 flex items-center justify-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                            <span>Chargement des parents...</span>
                          </div>
                        ) : availableParents.length === 0 ? (
                          <div className="p-3 text-center text-xs text-navy/40">Aucun compte parent disponible.</div>
                        ) : (
                          availableParents
                            .filter((p) => {
                              const q = parentSearchTerm.trim().toLowerCase();
                              if (!q) return true;
                              const name = `${p.firstName || ""} ${p.lastName || ""}`.toLowerCase();
                              return (
                                name.includes(q) ||
                                (p.email || "").toLowerCase().includes(q) ||
                                (p.phone || "").includes(q)
                              );
                            })
                            .map((p) => {
                              const isSelected = editFormData.parentIds.includes(p.id);
                              return (
                                <label
                                  key={p.id}
                                  className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-colors ${
                                    isSelected ? "bg-emerald-50" : "hover:bg-navy/5"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => {
                                        if (isSelected) {
                                          setEditFormData({
                                            ...editFormData,
                                            parentIds: editFormData.parentIds.filter((id) => id !== p.id),
                                          });
                                        } else {
                                          setEditFormData({
                                            ...editFormData,
                                            parentIds: [...editFormData.parentIds, p.id],
                                          });
                                        }
                                      }}
                                      className="rounded text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <div className="min-w-0">
                                      <span className="text-xs font-bold text-navy truncate block">
                                        {p.firstName} {p.lastName}
                                      </span>
                                      <span className="text-[10px] text-navy/50 truncate block">
                                        {p.phone ? `📞 ${p.phone}` : p.email ? `✉️ ${p.email}` : "Aucun contact"}
                                      </span>
                                    </div>
                                  </div>
                                  {p.children_count !== undefined && (
                                    <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                                      {p.children_count} enfant(s)
                                    </span>
                                  )}
                                </label>
                              );
                            })
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Si Parent : Éditer les élèves associés */}
                {viewingUser.role === "PARENT" && (
                  <div className="space-y-2 bg-white/80 p-3.5 rounded-2xl border border-emerald-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-emerald-950 uppercase flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        Enfants (Élèves) rattachés à ce parent
                      </label>
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {editFormData.studentIds.length} sélectionné(s)
                      </span>
                    </div>

                    <div className="max-h-36 overflow-y-auto divide-y divide-emerald-50 bg-white rounded-xl border border-emerald-100 p-1">
                      {loadingStudents ? (
                        <div className="p-3 text-center text-xs text-navy/40 flex items-center justify-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                          <span>Chargement...</span>
                        </div>
                      ) : availableStudents.length === 0 ? (
                        <div className="p-3 text-center text-xs text-navy/40">Aucun élève trouvé.</div>
                      ) : (
                        availableStudents.map((s) => {
                          const isSelected = editFormData.studentIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-colors ${
                                isSelected ? "bg-emerald-50" : "hover:bg-navy/5"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {
                                    if (isSelected) {
                                      setEditFormData({
                                        ...editFormData,
                                        studentIds: editFormData.studentIds.filter((id) => id !== s.id),
                                      });
                                    } else {
                                      setEditFormData({
                                        ...editFormData,
                                        studentIds: [...editFormData.studentIds, s.id],
                                      });
                                    }
                                  }}
                                  className="rounded text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className="text-xs font-bold text-navy truncate">
                                  {s.firstName} {s.lastName}
                                </span>
                              </div>
                              <span className="text-[9px] font-bold text-teal-dark bg-teal-50 px-1.5 py-0.5 rounded-full">
                                {s.className}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingUser(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="bg-orange hover:bg-orange/90 text-white font-bold text-xs px-5 py-2 rounded-xl shadow-md shadow-orange/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {editSaving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Enregistrement...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>Enregistrer les modifications</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {loadingDetails ? (
              <div className="py-16 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-turquoise animate-spin mx-auto" />
                <p className="text-xs font-bold text-navy/60">
                  Chargement des présences et du dossier scolaire...
                </p>
              </div>
            ) : !userDetailsData ? (
              <div className="py-12 text-center text-xs text-navy/40">
                Impossible de charger les données détaillées.
              </div>
            ) : (
              <div className="space-y-6">
                {/* SI ÉTUDIANT */}
                {viewingUser.role === "ETUDIANT" && userDetailsData.etudiantData && (
                  <div className="space-y-5">
                    {/* Navigation par Onglets Découplés */}
                    <div className="flex items-center gap-1.5 p-1 bg-navy/5 rounded-2xl border border-navy/5">
                      <button
                        type="button"
                        onClick={() => handleSwitchDossierTab("synthese")}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          dossierTab === "synthese"
                            ? "bg-white text-navy shadow-xs border border-navy/5 font-black"
                            : "text-navy/60 hover:text-navy hover:bg-white/40"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 text-orange" />
                        <span>Synthèse &amp; Contacts</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchDossierTab("presences")}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          dossierTab === "presences"
                            ? "bg-white text-navy shadow-xs border border-navy/5 font-black"
                            : "text-navy/60 hover:text-navy hover:bg-white/40"
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5 text-teal-dark" />
                        <span>
                          Présences
                          {attendanceStats ? ` (${attendanceStats.presenceRate}%)` : ""}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchDossierTab("devoirs")}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          dossierTab === "devoirs"
                            ? "bg-white text-navy shadow-xs border border-navy/5 font-black"
                            : "text-navy/60 hover:text-navy hover:bg-white/40"
                        }`}
                      >
                        <Award className="w-3.5 h-3.5 text-orange" />
                        <span>
                          Devoirs &amp; Notes
                          {gradesStats ? ` (${gradesStats.totalGraded})` : ""}
                        </span>
                      </button>
                    </div>

                    {/* ONGLET 1 : SYNTHÈSE, PARENTS & CONTACTS */}
                    {dossierTab === "synthese" && (
                      <div className="space-y-5 animate-in fade-in">
                        {/* Bloc Parents & Responsables Légaux (Contact Direct & Gestion) */}
                        <div className="bg-gradient-to-r from-emerald-50/80 via-teal-50/60 to-emerald-50/80 p-4 rounded-2xl border border-emerald-200/80 space-y-3 shadow-2xs">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-950">
                              <Users className="w-4 h-4 text-emerald-600" />
                              <span>👨‍👩‍👧 Parents &amp; Responsables Légaux</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/90 text-emerald-800 border border-emerald-200 shadow-2xs">
                                {userDetailsData.etudiantData.linkedParents?.length || 0} rattaché(s)
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  loadParentsList();
                                  setShowQuickLinkParentModal(!showQuickLinkParentModal);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-xl shadow-2xs transition-all cursor-pointer"
                              >
                                <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{showQuickLinkParentModal ? "Fermer l'association" : "+ Lier un parent"}</span>
                              </button>
                            </div>
                          </div>

                          {/* Sélecteur Rapide pour Associer un Parent Directement */}
                          {showQuickLinkParentModal && (
                            <div className="p-3.5 bg-white rounded-2xl border border-emerald-200 space-y-2.5 animate-in fade-in shadow-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                                  <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                                  Sélectionner un compte parent à rattacher
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowQuickLinkParentModal(false);
                                    openCreateModal("PARENT");
                                  }}
                                  className="text-[11px] font-bold text-orange hover:underline cursor-pointer"
                                >
                                  + Créer un nouveau parent
                                </button>
                              </div>

                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-navy/40 absolute left-2.5 top-2.5" />
                                <input
                                  type="text"
                                  placeholder="Rechercher par nom, téléphone ou email..."
                                  value={parentSearchTerm}
                                  onChange={(e) => setParentSearchTerm(e.target.value)}
                                  className="w-full pl-8 pr-3 py-1.5 bg-emerald-50/40 border border-emerald-200 rounded-xl text-xs text-navy focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              <div className="max-h-40 overflow-y-auto divide-y divide-emerald-50 border border-emerald-100 rounded-xl p-1">
                                {loadingParents ? (
                                  <div className="p-3 text-center text-xs text-navy/40 flex items-center justify-center gap-1.5">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                                    <span>Chargement des comptes parents...</span>
                                  </div>
                                ) : availableParents.length === 0 ? (
                                  <div className="p-3 text-center text-xs text-navy/40">Aucun compte parent trouvé.</div>
                                ) : (
                                  availableParents
                                    .filter((p) => {
                                      const alreadyLinked = userDetailsData.etudiantData.linkedParents?.some(
                                        (lp: any) => lp.id === p.id
                                      );
                                      if (alreadyLinked) return false;
                                      const q = parentSearchTerm.trim().toLowerCase();
                                      if (!q) return true;
                                      const name = `${p.firstName || ""} ${p.lastName || ""}`.toLowerCase();
                                      return (
                                        name.includes(q) ||
                                        (p.email || "").toLowerCase().includes(q) ||
                                        (p.phone || "").includes(q)
                                      );
                                    })
                                    .map((p) => (
                                      <div
                                        key={p.id}
                                        className="flex items-center justify-between p-2 rounded-lg hover:bg-emerald-50/70 transition-colors gap-2"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-navy truncate">
                                            {p.firstName} {p.lastName}
                                          </div>
                                          <div className="text-[10px] text-navy/50 truncate flex items-center gap-2">
                                            {p.phone && <span>📞 {p.phone}</span>}
                                            {p.email && <span>✉️ {p.email}</span>}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          disabled={linkingParentLoading}
                                          onClick={() => handleQuickLinkParent(p.id)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs transition-all cursor-pointer shrink-0 disabled:opacity-50"
                                        >
                                          {linkingParentLoading ? "Liaison..." : "Associer ➔"}
                                        </button>
                                      </div>
                                    ))
                                )}
                              </div>
                            </div>
                          )}

                          {(!userDetailsData.etudiantData.linkedParents || userDetailsData.etudiantData.linkedParents.length === 0) ? (
                            <div className="p-3.5 bg-white/90 rounded-xl border border-dashed border-emerald-300 text-xs text-emerald-900/80 flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                                <span>Aucun parent n&apos;est encore rattaché à cet élève.</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  loadParentsList();
                                  setShowQuickLinkParentModal(true);
                                }}
                                className="text-[11px] font-black text-emerald-700 hover:text-emerald-900 underline shrink-0 cursor-pointer"
                              >
                                + Lier un compte parent maintenant
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {userDetailsData.etudiantData.linkedParents.map((parent: any) => (
                                <div
                                  key={parent.id}
                                  className="bg-white p-3 rounded-xl border border-emerald-100 shadow-2xs space-y-1.5 relative group"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="font-black text-xs text-navy flex items-center gap-1.5 truncate">
                                      <span>{parent.firstName} {parent.lastName}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                                        {parent.relationshipType || "Parent"}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleUnlinkParent(parent.id)}
                                        className="text-[10px] text-red-400 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                                        title="Détacher ce parent de l'élève"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 flex-wrap text-xs pt-1 border-t border-emerald-50">
                                    {parent.phone ? (
                                      <a
                                        href={`tel:${parent.phone}`}
                                        className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-md hover:bg-emerald-100 transition-colors"
                                        title="Appeler le parent"
                                      >
                                        <Phone className="w-3 h-3 text-emerald-600" />
                                        <span>{parent.phone}</span>
                                      </a>
                                    ) : (
                                      <span className="text-[11px] text-navy/40 italic">Téléphone non renseigné</span>
                                    )}

                                    {parent.email && (
                                      <a
                                        href={`mailto:${parent.email}`}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-50 px-2 py-0.5 rounded-md hover:bg-sky-100 transition-colors"
                                        title="Écrire au parent"
                                      >
                                        <Mail className="w-3 h-3 text-sky-600" />
                                        <span className="truncate max-w-[130px]">{parent.email}</span>
                                      </a>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Classe de l'élève */}
                        <div className="bg-blue-vlight/60 p-3.5 rounded-2xl border border-navy/5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <GraduationCap className="w-5 h-5 text-teal-dark shrink-0" />
                            <div>
                              <div className="text-[10px] font-black uppercase tracking-wider text-navy/50">
                                Classe assignée
                              </div>
                              <div className="text-sm font-bold text-navy">
                                {userDetailsData.etudiantData.enrolledClass
                                  ? userDetailsData.etudiantData.enrolledClass.name
                                  : "Non encore inscrit dans une classe"}
                              </div>
                            </div>
                          </div>

                          {userDetailsData.etudiantData.enrolledClass && (
                            <span className="text-[10px] font-black uppercase tracking-wider bg-teal-50 text-teal-dark px-3 py-1 rounded-full border border-turquoise/20">
                              {userDetailsData.etudiantData.enrolledClass.cycle}
                            </span>
                          )}
                        </div>

                        {/* Synthèse des Accès Rapides Découplés */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div
                            onClick={() => handleSwitchDossierTab("presences")}
                            className="bg-white p-4 rounded-2xl border border-navy/10 shadow-2xs hover:border-turquoise/50 transition-all cursor-pointer group space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase text-teal-dark flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-turquoise" />
                                <span>Assiduité &amp; Présences</span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-turquoise group-hover:translate-x-1 transition-transform" />
                            </div>
                            <div className="text-sm font-bold text-navy">
                              {attendanceStats
                                ? `${attendanceStats.presenceRate}% d'assiduité (${attendanceStats.attendedSessions}/${attendanceStats.totalDeliveredSessions})`
                                : "Consulter l'historique des présences"}
                            </div>
                            <p className="text-[11px] text-navy/50 font-medium">
                              Émargements aux cours, absences et justificatifs
                            </p>
                          </div>

                          <div
                            onClick={() => handleSwitchDossierTab("devoirs")}
                            className="bg-white p-4 rounded-2xl border border-navy/10 shadow-2xs hover:border-orange/50 transition-all cursor-pointer group space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase text-orange flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5 text-orange" />
                                <span>Devoirs &amp; Évaluations</span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-orange group-hover:translate-x-1 transition-transform" />
                            </div>
                            <div className="text-sm font-bold text-navy">
                              {gradesStats && gradesStats.overallAverage !== null
                                ? `Moyenne : ${gradesStats.overallAverage} / 20 (${gradesStats.totalGraded} devoirs notés)`
                                : "Consulter les devoirs & relevé de notes"}
                            </div>
                            <p className="text-[11px] text-navy/50 font-medium">
                              Copies remises, notes obtenues et corrections
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ONGLET 2 : PRÉSENCES & ASSIDUITÉ (CHARGEMENT À LA DEMANDE) */}
                    {dossierTab === "presences" && (
                      loadingAttendanceTab ? (
                        <div className="py-16 text-center space-y-3">
                          <Loader2 className="w-7 h-7 text-turquoise animate-spin mx-auto" />
                          <p className="text-xs font-bold text-navy/60">
                            Chargement des présences et des émargements...
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4 animate-in fade-in">
                          {attendanceStats && (
                            <div className="flex items-center justify-between flex-wrap gap-2 p-3 bg-teal-50/60 border border-turquoise/20 rounded-2xl">
                              <div className="flex items-center gap-2">
                                <UserCheck className="w-4 h-4 text-teal-dark" />
                                <span className="text-xs font-black text-navy uppercase">
                                  Assiduité Globale : {attendanceStats.presenceRate}%
                                </span>
                              </div>
                              <div className="text-[11px] font-bold text-navy/60 flex items-center gap-3">
                                <span className="text-teal-dark">✅ {attendanceStats.attendedSessions} présent(s)</span>
                                <span className="text-red-600">❌ {attendanceStats.absentSessions} absent(s)</span>
                                <span>Total : {attendanceStats.totalDeliveredSessions} cours</span>
                              </div>
                            </div>
                          )}

                          <div className="border border-navy/10 rounded-2xl overflow-hidden max-h-80 overflow-y-auto">
                            {attendanceSessions.length === 0 ? (
                              <div className="p-8 text-center text-xs text-navy/40">
                                Aucune séance enregistrée pour cette classe.
                              </div>
                            ) : (
                              <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-blue-vlight/60 border-b border-navy/5 text-[10px] font-black uppercase text-navy/50 sticky top-0">
                                  <tr>
                                    <th className="py-2.5 px-3.5">Séance &amp; Matière</th>
                                    <th className="py-2.5 px-3.5">Date &amp; Heure</th>
                                    <th className="py-2.5 px-3.5 text-right">Émargement / Statut</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-navy/5">
                                  {attendanceSessions.map((sess: any) => {
                                    const date = new Date(sess.startTime);
                                    const isPresent = sess.present;
                                    const isPrior = sess.isPriorToEnrollment;
                                    const isEnded = sess.sessionStatus === "ended";

                                    return (
                                      <tr key={sess.sessionId} className="hover:bg-blue-vlight/30 transition-colors">
                                        <td className="py-2.5 px-3.5">
                                          <div className="font-bold text-navy">{sess.title}</div>
                                          <div className="text-[10px] text-navy/50">{sess.subjectName}</div>
                                        </td>
                                        <td className="py-2.5 px-3.5 text-navy/60 font-medium">
                                          {date.toLocaleDateString("fr-FR", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                          })}{" "}
                                          à {date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                                        </td>
                                        <td className="py-2.5 px-3.5 text-right">
                                          {isPresent ? (
                                            <span className="inline-flex items-center gap-1 font-bold text-teal-dark bg-teal-50 border border-turquoise/20 px-2.5 py-0.5 rounded-full text-[10px]">
                                              <CheckCircle2 className="w-3 h-3 text-turquoise" /> Présent
                                            </span>
                                          ) : isPrior ? (
                                            <span
                                              className="inline-flex items-center gap-1 font-bold text-navy/60 bg-navy/5 border border-navy/10 px-2.5 py-0.5 rounded-full text-[10px]"
                                              title="Cette séance s'est déroulée avant l'inscription de l'élève"
                                            >
                                              <span>ℹ️ Non inscrit à cette date</span>
                                            </span>
                                          ) : isEnded ? (
                                            <span className="inline-flex items-center gap-1 font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full text-[10px]">
                                              <XCircle className="w-3 h-3 text-red-500" /> Absent
                                            </span>
                                          ) : (
                                            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full">
                                              ⏳ Programmé
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>

                          {/* Bouton Keyset Pagination Load More */}
                          {attendanceHasMore && (
                            <div className="pt-2 text-center">
                              <button
                                type="button"
                                onClick={handleLoadMoreAttendance}
                                disabled={loadingMoreAttendance}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-dark font-bold text-xs border border-turquoise/20 transition-all cursor-pointer disabled:opacity-50"
                              >
                                {loadingMoreAttendance ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Chargement des séances...</span>
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3.5 h-3.5" />
                                    <span>Charger les 8 séances suivantes</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    )}

                    {/* ONGLET 3 : DEVOIRS & RELEVÉ DE NOTES (CHARGEMENT À LA DEMANDE) */}
                    {dossierTab === "devoirs" && (
                      loadingGradesTab ? (
                        <div className="py-16 text-center space-y-3">
                          <Loader2 className="w-7 h-7 text-orange animate-spin mx-auto" />
                          <p className="text-xs font-bold text-navy/60">
                            Chargement des devoirs et des évaluations...
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4 animate-in fade-in">
                          {gradesStats && (
                            <div className="flex items-center justify-between flex-wrap gap-2 p-3 bg-orange/5 border border-orange/20 rounded-2xl">
                              <div className="flex items-center gap-2">
                                <Award className="w-4 h-4 text-orange" />
                                <span className="text-xs font-black text-navy uppercase">
                                  {gradesStats.overallAverage !== null
                                    ? `Moyenne Générale : ${gradesStats.overallAverage} / 20`
                                    : "Moyenne Générale : Pas encore de note"}
                                </span>
                              </div>
                              <div className="text-[11px] font-bold text-navy/60 flex items-center gap-3">
                                <span className="text-emerald-700">📝 {gradesStats.totalGraded} noté(s)</span>
                                <span>Total remis : {gradesStats.totalSubmissions}</span>
                              </div>
                            </div>
                          )}

                          <div className="border border-navy/10 rounded-2xl overflow-hidden max-h-80 overflow-y-auto">
                            {studentGrades.length === 0 ? (
                              <div className="p-8 text-center text-xs text-navy/40">
                                Aucun devoir rendu ou noté pour le moment.
                              </div>
                            ) : (
                              <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-blue-vlight/60 border-b border-navy/5 text-[10px] font-black uppercase text-navy/50 sticky top-0">
                                  <tr>
                                    <th className="py-2.5 px-3.5">Devoir &amp; Matière</th>
                                    <th className="py-2.5 px-3.5">Date de dépôt</th>
                                    <th className="py-2.5 px-3.5">Note / Barème</th>
                                    <th className="py-2.5 px-3.5 text-right">Appréciation</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-navy/5">
                                  {studentGrades.map((g: any) => (
                                  <tr key={g.id} className="hover:bg-blue-vlight/30 transition-colors">
                                    <td className="py-2.5 px-3.5">
                                      <div className="font-bold text-navy">{g.assignmentTitle}</div>
                                      <div className="text-[10px] text-navy/50">{g.subjectName}</div>
                                    </td>
                                    <td className="py-2.5 px-3.5 text-navy/60 font-medium">
                                      {new Date(g.submittedAt).toLocaleDateString("fr-FR", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                      })}
                                    </td>
                                    <td className="py-2.5 px-3.5">
                                      {g.grade !== null && g.grade !== undefined ? (
                                        <span className="inline-flex items-center gap-1 font-mono font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg text-xs">
                                          {g.grade} / {g.maxPoints}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-bold text-orange bg-orange/10 px-2 py-0.5 rounded-full">
                                          En attente de correction
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-right text-navy/70 italic text-[11px]">
                                      {g.feedback ? `« ${g.feedback} »` : "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>

                        {/* Bouton Keyset Pagination Load More Devoirs */}
                        {gradeHasMore && (
                          <div className="pt-2 text-center">
                            <button
                              type="button"
                              onClick={handleLoadMoreGrades}
                              disabled={loadingMoreGrades}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange/10 hover:bg-orange/20 text-orange font-bold text-xs border border-orange/20 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {loadingMoreGrades ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Chargement des devoirs...</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" />
                                  <span>Charger les 8 devoirs suivants</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}

                {/* SI PROFESSEUR */}
                {viewingUser.role === "PROF" && userDetailsData.profData && (
                  <div className="space-y-5">
                    {/* Matières Assignées */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-navy/50 block">
                        Matières &amp; Classes Enseignées ({userDetailsData.profData.assignedSubjects.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {userDetailsData.profData.assignedSubjects.length === 0 ? (
                          <div className="text-xs text-navy/40">Aucune matière assignée pour le moment.</div>
                        ) : (
                          userDetailsData.profData.assignedSubjects.map((sub: any) => (
                            <div
                              key={sub.id}
                              className="px-3 py-1.5 rounded-xl bg-teal-50 border border-turquoise/20 text-xs font-bold text-teal-dark flex items-center gap-1.5"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-turquoise" />
                              <span>{sub.name}</span>
                              <span className="text-[10px] text-navy/50 font-normal">({sub.className})</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Statistiques Enseignement */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="bg-white p-3.5 rounded-2xl border border-navy/10 shadow-2xs">
                        <span className="text-[10px] font-black uppercase text-navy/40 block mb-0.5">
                          Matières Enseignées
                        </span>
                        <div className="text-2xl font-black text-navy">
                          {userDetailsData.profData.stats.totalAssignedSubjects}
                        </div>
                        <span className="text-[10px] text-navy/50">Disciplines actives</span>
                      </div>

                      <div className="bg-white p-3.5 rounded-2xl border border-navy/10 shadow-2xs">
                        <span className="text-[10px] font-black uppercase text-turquoise block mb-0.5">
                          Séances Planifiées
                        </span>
                        <div className="text-2xl font-black text-turquoise">
                          {userDetailsData.profData.stats.totalSessionsCreated}
                        </div>
                        <span className="text-[10px] text-navy/50">Séances enregistrées</span>
                      </div>

                      <div className="bg-white p-3.5 rounded-2xl border border-navy/10 shadow-2xs">
                        <span className="text-[10px] font-black uppercase text-orange block mb-0.5">
                          Devoirs &amp; Évaluations
                        </span>
                        <div className="text-2xl font-black text-orange">
                          {userDetailsData.profData.stats.totalAssignmentsCreated}
                        </div>
                        <span className="text-[10px] text-navy/50">Devoirs créés</span>
                      </div>
                    </div>

                    {/* Historique des Derniers Cours */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-wider text-navy flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-orange" />
                          Dernières Séances de Cours ({userDetailsData.profData.sessionsHistory.length})
                        </h4>
                      </div>

                      <div className="border border-navy/10 rounded-2xl overflow-hidden max-h-48 overflow-y-auto">
                        {userDetailsData.profData.sessionsHistory.length === 0 ? (
                          <div className="p-6 text-center text-xs text-navy/40">
                            Aucun cours planifié pour le moment.
                          </div>
                        ) : (
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-blue-vlight/60 border-b border-navy/5 text-[10px] font-black uppercase text-navy/50 sticky top-0">
                              <tr>
                                <th className="py-2 px-3">Titre &amp; Matière</th>
                                <th className="py-2 px-3">Classe</th>
                                <th className="py-2 px-3 text-right">Date &amp; Heure</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-navy/5">
                              {userDetailsData.profData.sessionsHistory.map((sess: any) => {
                                const date = new Date(sess.startTime);

                                return (
                                  <tr key={sess.sessionId} className="hover:bg-blue-vlight/30">
                                    <td className="py-2 px-3">
                                      <div className="font-bold text-navy">{sess.title}</div>
                                      <div className="text-[10px] text-navy/50">{sess.subjectName}</div>
                                    </td>
                                    <td className="py-2 px-3 text-navy/70 font-medium">
                                      {sess.className}
                                    </td>
                                    <td className="py-2 px-3 text-right text-navy/60 font-medium text-[11px]">
                                      {date.toLocaleDateString("fr-FR", {
                                        day: "numeric",
                                        month: "short",
                                      })}{" "}
                                      à {date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* SI PARENT */}
                {viewingUser.role === "PARENT" && userDetailsData.parentData && (
                  <div className="space-y-4">
                    <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Users className="w-5 h-5 text-emerald-700" />
                        <div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                            Compte Responsable Légal
                          </div>
                          <div className="text-sm font-bold text-navy">
                            {userDetailsData.parentData.linkedStudents?.length || 0} enfant(s) rattaché(s)
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-black uppercase px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Parent d&apos;élève
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-navy flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        Liste des Enfants Rattachés
                      </h4>

                      {(!userDetailsData.parentData.linkedStudents || userDetailsData.parentData.linkedStudents.length === 0) ? (
                        <div className="p-8 text-center text-xs text-navy/40 bg-blue-vlight/30 rounded-2xl">
                          Aucun élève n&apos;est actuellement rattaché à ce compte parent.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {userDetailsData.parentData.linkedStudents.map((child: any) => (
                            <div
                              key={child.id}
                              className="p-3.5 rounded-2xl bg-white border border-emerald-100 shadow-2xs flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-black flex items-center justify-center text-xs shadow-2xs shrink-0">
                                  {child.firstName?.[0]?.toUpperCase() || "E"}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-navy truncate">
                                    {child.firstName} {child.lastName}
                                  </div>
                                  <div className="text-[10px] text-teal-dark font-bold truncate">
                                    Classe : {child.className}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const childProfile = profiles.find((p) => p.id === child.id) || {
                                    id: child.id,
                                    firstName: child.firstName,
                                    lastName: child.lastName,
                                    email: child.email,
                                    phone: child.phone,
                                    role: "ETUDIANT",
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString(),
                                    avatarUrl: child.avatarUrl,
                                  };
                                  handleViewUserDetails(childProfile as Profile);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-turquoise/10 hover:bg-turquoise/20 text-teal-dark font-bold text-[11px] transition-colors cursor-pointer shrink-0"
                              >
                                Voir dossier ➔
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SI ADMINISTRATEUR OU SUPER ADMIN */}
                {(viewingUser.role === "ADMIN" || viewingUser.role === "VIE_SCOLAIRE" || viewingUser.role === "DIRECTION" || viewingUser.role === "SUPER_ADMIN") && (
                  <div className="space-y-6">
                    <div className="bg-purple-50/60 p-4 rounded-2xl border border-purple-200/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <ShieldAlert className="w-5 h-5 text-purple-700" />
                        <div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                            Niveau d&apos;Accès Système
                          </div>
                          <div className="text-sm font-bold text-navy">
                            {viewingUser.role === "SUPER_ADMIN" || viewingUser.role === "DIRECTION"
                              ? "Direction / Super Administrateur — Accès Intégral & Sécurité Totale"
                              : viewingUser.role === "VIE_SCOLAIRE"
                              ? "Vie Scolaire — Suivi Présences & Absences"
                              : "Administrateur Scolarité — Gestion Pédagogique"}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-black uppercase px-3 py-1 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                        {ROLE_LABEL[viewingUser.role]}
                      </span>
                    </div>

                    {/* Activités Administratives / Logs récents */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-wider text-navy flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 text-purple-600" />
                          Journal des Actions Récentes de l&apos;Administrateur
                        </h4>
                        <span className="text-[11px] text-navy/50 font-bold">
                          {userDetailsData.adminData?.logs?.length || 0} action(s)
                        </span>
                      </div>

                      <div className="border border-navy/10 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                        {!userDetailsData.adminData?.logs || userDetailsData.adminData.logs.length === 0 ? (
                          <div className="p-8 text-center text-xs text-navy/40">
                            Aucune action enregistrée pour le moment.
                          </div>
                        ) : (
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-blue-vlight/60 border-b border-navy/5 text-[10px] font-black uppercase text-navy/50 sticky top-0">
                              <tr>
                                <th className="py-2.5 px-4">Action</th>
                                <th className="py-2.5 px-4">Détails</th>
                                <th className="py-2.5 px-4 text-right">Date &amp; Heure</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-navy/5">
                              {userDetailsData.adminData.logs.map((log: any) => {
                                const date = new Date(log.createdAt);
                                return (
                                  <tr key={log.id} className="hover:bg-blue-vlight/30">
                                    <td className="py-3 px-4 font-bold text-navy">
                                      <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full text-[10px] font-mono">
                                        {log.action}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-navy/70 text-[11px]">
                                      {JSON.stringify(log.details || {})}
                                    </td>
                                    <td className="py-3 px-4 text-right text-navy/50 text-[10px] font-mono">
                                      {date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à{" "}
                                      {date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setViewingUser(null)}
              className="w-full bg-navy hover:bg-navy/90 text-white font-bold text-xs py-3.5 rounded-2xl transition-colors cursor-pointer"
            >
              Fermer le dossier
            </button>
          </div>
        </div>
      )}

      {/* VISIONNEUSE REPLAY DANS LA FICHE */}
      {selectedReplayUrl && (
        <div className="fixed inset-0 md:left-72 z-60 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-4xl w-full shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy/5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Replay Vidéo de Cours
                </span>
                <h3 className="text-lg font-black text-navy">{selectedReplayTitle}</h3>
              </div>
              <button
                onClick={() => setSelectedReplayUrl(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-video">
              <ReplayPlayer src={selectedReplayUrl} title={selectedReplayTitle} />
            </div>

            <button
              onClick={() => setSelectedReplayUrl(null)}
              className="w-full bg-navy text-white text-xs font-bold py-3 rounded-xl hover:bg-navy/90 transition-colors"
            >
              Fermer la vidéo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
