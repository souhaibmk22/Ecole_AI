"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  KeyRound,
  CalendarCheck,
  Award,
  Users,
  Shield,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Copy,
  Check,
  Link2,
  Unlink,
  RefreshCw,
  BookOpen,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Wallet,
  ShieldAlert,
  Trash2,
  FileText,
  Printer,
} from "lucide-react";
import { Role, ROLE_LABEL } from "@/lib/types";
import { formatDa } from "@/lib/api";
import { filterItemsByPeriod, printAttendancePdf } from "@/lib/printAttendancePdf";
import EnrollmentDocumentsPanel from "@/components/platform/EnrollmentDocumentsPanel";
import {
  updateUserProfileAdminAction,
  resetUserPassword,
  toggleUserActiveAction,
  deleteUserAccount,
  toggleStudentFinanceVisibilityAction,
  linkSingleParentToStudentAction,
  unlinkParentFromStudentAction,
} from "../actions";
import { fetchPaginatedAttendanceAction } from "../../presences/actions";

interface UserDetailClientViewProps {
  user: any;
  callerRole: Role;
  allClasses: Array<{ id: string; name: string }>;
  allParents: Array<{ id: string; firstName: string; lastName: string; email?: string }>;
  allStudents: Array<{ id: string; firstName: string; lastName: string; email?: string }>;
  initialParentLinks: any[];
  initialEnrollments: any[];
  initialGrades: any;
  initialTeacherSubjects: any[];
  initialTab?: string;
  token?: string | null;
  actorId?: string;
}

const STATUS_STYLE: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RETARD: "bg-amber-50 text-amber-700 border-amber-200",
  ABSENT: "bg-red-50 text-red-700 border-red-200",
  EXCUSE: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function UserDetailClientView({
  user: initialUser,
  callerRole,
  allClasses,
  allParents,
  allStudents,
  initialParentLinks,
  initialEnrollments,
  initialGrades,
  initialTeacherSubjects,
  initialTab = "profil",
  token,
  actorId,
}: UserDetailClientViewProps) {
  const router = useRouter();
  const [user, setUser] = useState<any>(initialUser);
  const canManageSecurity =
    callerRole === "ADMIN" || callerRole === "DIRECTION" || callerRole === "SUPER_ADMIN";
  const canViewFinance = canManageSecurity;
  const isStudent = user.role === "ETUDIANT";
  const isProf = user.role === "PROF";
  const isParent = user.role === "PARENT";

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setErrorBanner(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Profil form
  const [firstName, setFirstName] = useState(user.firstName || "");
  const [lastName, setLastName] = useState(user.lastName || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [classId, setClassId] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Mot de passe
  const [customPwd, setCustomPwd] = useState("");
  const [resettingPwd, setResettingPwd] = useState(false);
  const [generatedPwd, setGeneratedPwd] = useState<string | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  // Statut compte & motif de désactivation / suspension
  const [togglingActive, setTogglingActive] = useState(false);
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("Impayé / Non-paiement");
  const [suspendNote, setSuspendNote] = useState("");
  const [lastSuspendReason, setLastSuspendReason] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingFinance, setTogglingFinance] = useState(false);

  // Liens Parent <-> Élève
  const [parentLinks, setParentLinks] = useState<any[]>(initialParentLinks);
  const [selectedLinkId, setSelectedLinkId] = useState("");
  const [linkingBusy, setLinkingBusy] = useState(false);

  // Présences paginées
  const [attLoading, setAttLoading] = useState(false);
  const [attPage, setAttPage] = useState(1);
  const [attStatus, setAttStatus] = useState("ALL");
  const [attPeriod, setAttPeriod] = useState("LAST_MONTH");
  const [attData, setAttData] = useState<{
    items: any[];
    total: number;
    totalPages: number;
    stats: any;
  }>({ items: [], total: 0, totalPages: 1, stats: null });

  const loadAttendance = useCallback(async () => {
    if (!isStudent && !isProf) return;
    setAttLoading(true);
    const res = await fetchPaginatedAttendanceAction({
      target: isProf ? "TEACHERS" : "STUDENTS",
      studentId: isStudent ? user.id : undefined,
      teacherId: isProf ? user.id : undefined,
      status: attStatus,
      page: attPage,
      limit: 10,
    });
    if (res.success) {
      setAttData({
        items: res.items,
        total: res.total,
        totalPages: res.totalPages,
        stats: res.stats,
      });
    }
    setAttLoading(false);
  }, [attPage, attStatus, isProf, isStudent, user.id]);

  useEffect(() => {
    if (activeTab === "presences" && (isStudent || isProf)) {
      loadAttendance();
    }
  }, [activeTab, isProf, isStudent, loadAttendance]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateUserProfileAdminAction({
      userId: user.id,
      firstName,
      lastName,
      email,
      phone,
      classId: isStudent && classId ? classId : undefined,
    });
    setSavingProfile(false);
    if (res.success) {
      setUser((prev: any) => ({ ...prev, firstName, lastName, email, phone }));
      showToast("Informations du compte enregistrées.");
      router.refresh();
    } else {
      setErrorBanner(res.error || "Erreur lors de la mise à jour.");
    }
  };

  const handleResetPassword = async (useAuto: boolean) => {
    if (!useAuto && customPwd.trim().length < 6) {
      setErrorBanner("Le mot de passe personnalisé doit contenir au moins 6 caractères.");
      return;
    }
    setResettingPwd(true);
    setGeneratedPwd(null);
    const res = await resetUserPassword(user.id, useAuto ? undefined : customPwd.trim());
    setResettingPwd(false);
    if (res.success) {
      setGeneratedPwd(res.tempPassword);
      setCustomPwd("");
      showToast("Mot de passe réinitialisé et enregistré en base de données.");
    } else {
      setErrorBanner(res.error || "Échec de la réinitialisation du mot de passe.");
    }
  };

  const handleToggleActive = async (nextActive: boolean, reasonText?: string) => {
    setTogglingActive(true);
    const res = await toggleUserActiveAction(user.id, nextActive, reasonText);
    setTogglingActive(false);
    if (res.success) {
      setUser((prev: any) => ({ ...prev, isActive: nextActive }));
      if (!nextActive) {
        setLastSuspendReason(reasonText || null);
        setSuspendModalOpen(false);
        setSuspendNote("");
        showToast(
          `Compte désactivé / suspendu${reasonText ? ` (${reasonText})` : ""}.`
        );
      } else {
        setLastSuspendReason(null);
        showToast("Compte réactivé avec succès.");
      }
      router.refresh();
    } else {
      setErrorBanner(res.error || "Erreur lors du changement de statut.");
    }
  };

  const handleToggleFinance = async () => {
    const next = user.canStudentViewFinance === false;
    setTogglingFinance(true);
    const res = await toggleStudentFinanceVisibilityAction(user.id, next);
    setTogglingFinance(false);
    if (res.success) {
      setUser((prev: any) => ({ ...prev, canStudentViewFinance: next }));
      showToast(
        next
          ? "L'élève peut désormais consulter son état financier."
          : "État financier masqué pour l'élève."
      );
    } else {
      setErrorBanner(res.error || "Erreur lors de la mise à jour.");
    }
  };

  const handleAddLink = async () => {
    if (!selectedLinkId) return;
    setLinkingBusy(true);
    const res = isStudent
      ? await linkSingleParentToStudentAction(user.id, selectedLinkId)
      : await linkSingleParentToStudentAction(selectedLinkId, user.id);
    setLinkingBusy(false);
    if (res.success) {
      const target = isStudent
        ? allParents.find((p) => p.id === selectedLinkId)
        : allStudents.find((s) => s.id === selectedLinkId);
      setParentLinks((prev) => [
        ...prev,
        isStudent
          ? { id: `tmp-${Date.now()}`, studentId: user.id, parentId: selectedLinkId, parent: target }
          : { id: `tmp-${Date.now()}`, parentId: user.id, studentId: selectedLinkId, student: target },
      ]);
      setSelectedLinkId("");
      showToast("Rattachement familial ajouté.");
      router.refresh();
    } else {
      setErrorBanner(res.error || "Impossible d'ajouter ce lien.");
    }
  };

  const handleRemoveLink = async (link: any) => {
    setLinkingBusy(true);
    const res = await unlinkParentFromStudentAction(link.studentId, link.parentId);
    setLinkingBusy(false);
    if (res.success) {
      setParentLinks((prev) =>
        prev.filter((l) => !(l.studentId === link.studentId && l.parentId === link.parentId))
      );
      showToast("Lien familial supprimé.");
      router.refresh();
    } else {
      setErrorBanner(res.error || "Impossible de supprimer ce lien.");
    }
  };

  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Sans nom";
  const initials =
    user.firstName && user.lastName
      ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

  const tabs: Array<{ id: string; label: string; icon: any; show: boolean }> = [
    { id: "profil", label: "Profil & Infos", icon: User, show: true },
    { id: "presences", label: "Présences & Assiduité", icon: CalendarCheck, show: isStudent || isProf },
    { id: "password", label: "Mot de passe & Sécurité", icon: KeyRound, show: canManageSecurity },
    { id: "pedagogie", label: isProf ? "Matières" : "Notes & Devoirs", icon: Award, show: isStudent || isProf },
    { id: "famille", label: isParent ? "Enfants rattachés" : "Parents rattachés", icon: Users, show: isStudent || isParent },
    { id: "inscriptions", label: "Inscriptions & F02.6", icon: Wallet, show: isStudent && canViewFinance },
    { id: "documents", label: "Documents (F02.4)", icon: FileText, show: isStudent && canViewFinance },
  ];

  const gradesList: any[] = Array.isArray(initialGrades?.submissions)
    ? initialGrades.submissions
    : Array.isArray(initialGrades?.grades)
    ? initialGrades.grades
    : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Retour + En-tête fiche utilisateur */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin/utilisateurs"
          className="inline-flex items-center gap-2 text-xs font-bold text-navy/70 hover:text-navy bg-white border border-navy/10 px-4 py-2.5 rounded-2xl shadow-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-orange" />
          <span>Retour aux utilisateurs</span>
        </Link>

        <span
          className={`text-[11px] font-black uppercase px-3 py-1.5 rounded-full border ${
            user.isActive !== false
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          {user.isActive !== false ? "Compte Actif" : "Compte Suspendu"}
        </span>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}
      {errorBanner && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Carte d'identité */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-turquoise to-teal-dark text-white font-black text-xl flex items-center justify-center shadow-md shrink-0">
            {initials}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
              {fullName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-navy/60 font-medium">
              <span className="font-mono bg-blue-vlight px-2.5 py-0.5 rounded-lg text-navy font-bold">
                @{user.pseudo || "sans-pseudo"}
              </span>
              {user.email && <span>• {user.email}</span>}
              {user.phone && <span>• {user.phone}</span>}
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-50 text-teal-dark border border-teal-200">
                {ROLE_LABEL[user.role as Role] || user.role}
              </span>
              {user.levelCode && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-vlight text-navy border border-navy/10">
                  Niveau : {user.levelCode}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageSecurity && (
            <>
              {user.isActive !== false ? (
                <button
                  type="button"
                  disabled={togglingActive}
                  onClick={() => setSuspendModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-black border bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Suspendre</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={togglingActive}
                  onClick={() => handleToggleActive(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-black border bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{togglingActive ? "Réactivation..." : "Réactiver le compte"}</span>
                </button>
              )}

              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-black border bg-red-50 hover:bg-red-100 text-red-700 border-red-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>Supprimer</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modale de confirmation de suppression */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-navy">Supprimer ce compte ?</h3>
              <p className="text-xs text-navy/60">
                Êtes-vous sûr de vouloir supprimer / désactiver définitivement le compte de{" "}
                <strong>{fullName}</strong> ?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  const res = await deleteUserAccount(user.id);
                  setDeleting(false);
                  if (res.success) {
                    router.push("/admin/utilisateurs");
                    router.refresh();
                  } else {
                    setDeleteModalOpen(false);
                    setErrorBanner(res.error || "Impossible de supprimer ce compte.");
                  }
                }}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Suppression..." : "Confirmer la suppression"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bandeau compte désactivé / suspendu */}
      {user.isActive === false && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-black">Ce compte est actuellement désactivé / suspendu.</div>
              <div className="text-red-700 mt-0.5">
                L&apos;utilisateur ne peut plus se connecter à la plateforme.
                {lastSuspendReason ? (
                  <>
                    {" "}
                    Motif : <strong>{lastSuspendReason}</strong>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modale de désactivation / suspension avec motif */}
      {suspendModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-navy">
                Désactiver / Suspendre le compte
              </h3>
              <p className="text-xs text-navy/60">
                Indiquez le motif de désactivation de <strong>{fullName}</strong> (enregistré dans le journal d&apos;audit).
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  Motif principal
                </label>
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
              </div>

              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  Détail / Note complémentaire (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={suspendNote}
                  onChange={(e) => setSuspendNote(e.target.value)}
                  placeholder="Ex : Mois de décembre non réglé malgré relance..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:border-red-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={togglingActive}
                onClick={() => {
                  const fullReason = suspendNote.trim()
                    ? `${suspendReason} — ${suspendNote.trim()}`
                    : suspendReason;
                  handleToggleActive(false, fullReason);
                }}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {togglingActive ? "Suspension..." : "Confirmer la désactivation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Onglets de la fiche dédiée */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs">
        {tabs
          .filter((t) => t.show)
          .map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  active ? "bg-navy text-white shadow-xs" : "text-navy/65 hover:bg-blue-vlight"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-turquoise" : "text-navy/40"}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
      </div>

      {/* ==================== ONGLET PROFIL ==================== */}
      {activeTab === "profil" && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5 max-w-3xl">
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <User className="w-5 h-5 text-turquoise" />
            Modifier les informations du compte
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Prénom</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Nom</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
            </div>

            {isStudent && (
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  Affecter à une classe (optionnel)
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                >
                  <option value="">Ne pas modifier la classe</option>
                  {allClasses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {isStudent && canViewFinance && (
                <button
                  type="button"
                  disabled={togglingFinance}
                  onClick={handleToggleFinance}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-vlight border border-navy/10 text-navy hover:bg-navy/5 cursor-pointer"
                >
                  Visibilité finance élève :{" "}
                  <strong className={user.canStudentViewFinance !== false ? "text-emerald-700" : "text-rose-700"}>
                    {user.canStudentViewFinance !== false ? "Autorisée" : "Masquée"}
                  </strong>
                </button>
              )}
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 bg-navy hover:bg-navy/90 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Enregistrer les modifications</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ONGLET PRÉSENCES ==================== */}
      {activeTab === "presences" && (isStudent || isProf) && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-turquoise" />
                Historique complet des présences
              </h2>
              <p className="text-xs text-navy/60">
                Données réelles paginées depuis PostgreSQL (ms-scolarite).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={attPeriod}
                onChange={(e) => setAttPeriod(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              >
                <option value="ALL">Toute la période</option>
                <option value="30D">30 derniers jours</option>
                <option value="THIS_MONTH">Ce mois</option>
                <option value="LAST_MONTH">Mois dernier</option>
                <option value="90D">3 derniers mois</option>
              </select>
              <select
                value={attStatus}
                onChange={(e) => {
                  setAttStatus(e.target.value);
                  setAttPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              >
                <option value="ALL">Tous les statuts</option>
                <option value="PRESENT">PRÉSENT</option>
                <option value="RETARD">RETARD</option>
                <option value="ABSENT">ABSENT</option>
                <option value="EXCUSE">EXCUSÉ</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const filtered = filterItemsByPeriod(attData.items, attPeriod);
                  const periodLabel =
                    attPeriod === "LAST_MONTH"
                      ? "Mois dernier"
                      : attPeriod === "THIS_MONTH"
                      ? "Ce mois"
                      : attPeriod === "30D"
                      ? "30 derniers jours"
                      : attPeriod === "90D"
                      ? "3 derniers mois"
                      : "Toute la période";
                  printAttendancePdf({
                    title: isProf
                      ? `Fiche de Présence Professeur — ${fullName}`
                      : `Fiche de Présence Élève — ${fullName}`,
                    subtitle: `Période : ${periodLabel} • Statut : ${attStatus}`,
                    personLabel: isProf ? "Professeur" : "Élève",
                    items: filtered.map((it) => ({
                      ...it,
                      personName: fullName,
                    })),
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-navy/15 hover:bg-slate-100 text-xs font-black text-navy cursor-pointer"
                title={isProf ? "Imprimer le relevé de présence prof (justificatif de paie)" : "Imprimer le relevé d'assiduité élève"}
              >
                <Printer className="w-3.5 h-3.5 text-orange" />
                Imprimer PDF
              </button>
              <button
                type="button"
                onClick={loadAttendance}
                className="p-2 rounded-xl bg-slate-50 border border-navy/15 hover:bg-slate-100 cursor-pointer"
                title="Actualiser"
              >
                <RefreshCw className={`w-4 h-4 text-navy ${attLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {attData.stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-slate-50 rounded-2xl p-3 border border-navy/5">
                <div className="text-[10px] font-black uppercase text-navy/50">Total</div>
                <div className="text-xl font-black text-navy">{attData.stats.total ?? attData.total}</div>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200/70">
                <div className="text-[10px] font-black uppercase text-emerald-700 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Présents
                </div>
                <div className="text-xl font-black text-emerald-800">{attData.stats.present ?? 0}</div>
              </div>
              <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200/70">
                <div className="text-[10px] font-black uppercase text-amber-700 flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3" /> Retards
                </div>
                <div className="text-xl font-black text-amber-800">{attData.stats.retard ?? 0}</div>
              </div>
              <div className="bg-red-50 rounded-2xl p-3 border border-red-200/70">
                <div className="text-[10px] font-black uppercase text-red-700 flex items-center justify-center gap-1">
                  <XCircle className="w-3 h-3" /> Absents
                </div>
                <div className="text-xl font-black text-red-800">{attData.stats.absent ?? 0}</div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto border border-navy/10 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60">
                <tr>
                  <th className="px-4 py-3">Séance / Matière</th>
                  <th className="px-4 py-3">Classe</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {attLoading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-navy/50">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-turquoise" />
                      Chargement des présences...
                    </td>
                  </tr>
                ) : attData.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-navy/50">
                      Aucun enregistrement de présence trouvé.
                    </td>
                  </tr>
                ) : (
                  attData.items.map((it: any, idx: number) => {
                    const st = it.status || "PRESENT";
                    return (
                      <tr key={it.id || idx} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-bold text-navy">{it.sessionTitle || "Séance"}</div>
                          <div className="text-[11px] text-navy/50">{it.subjectName || ""}</div>
                        </td>
                        <td className="px-4 py-3 text-navy/70">{it.className || "—"}</td>
                        <td className="px-4 py-3 text-navy/60 whitespace-nowrap">
                          {it.dateIso
                            ? new Date(it.dateIso).toLocaleDateString("fr-FR", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                              STATUS_STYLE[st] || STATUS_STYLE.PRESENT
                            }`}
                          >
                            {st}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-navy/60">
            <span>
              Page {attPage} / {attData.totalPages} ({attData.total} résultat{attData.total > 1 ? "s" : ""})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={attPage <= 1 || attLoading}
                onClick={() => setAttPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Précédent
              </button>
              <button
                type="button"
                disabled={attPage >= attData.totalPages || attLoading}
                onClick={() => setAttPage((p) => Math.min(attData.totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                Suivant <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ONGLET MOT DE PASSE ==================== */}
      {activeTab === "password" && canManageSecurity && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5 max-w-2xl">
          <div>
            <h2 className="text-lg font-black text-navy flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-orange" />
              Modifier / Réinitialiser le mot de passe
            </h2>
            <p className="text-xs text-navy/60 mt-1">
              Définissez un nouveau mot de passe personnalisé ou générez-en un automatiquement. La modification est enregistrée directement dans PostgreSQL et tracée dans l&apos;audit.
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-[11px] font-bold text-navy uppercase">
              Nouveau mot de passe personnalisé (min. 6 caractères)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={customPwd}
                onChange={(e) => setCustomPwd(e.target.value)}
                placeholder="Ex : Soutien2027!"
                className="flex-1 px-4 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-sm font-mono font-bold text-navy outline-none focus:border-turquoise"
              />
              <button
                type="button"
                disabled={resettingPwd}
                onClick={() => handleResetPassword(false)}
                className="px-5 py-2.5 bg-navy hover:bg-navy/90 text-white rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {resettingPwd ? "Enregistrement..." : "Appliquer ce MDP"}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-navy/5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-navy/60">Ou générer automatiquement un mot de passe fort :</span>
            <button
              type="button"
              disabled={resettingPwd}
              onClick={() => handleResetPassword(true)}
              className="px-5 py-2.5 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {resettingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>Générer un nouveau mot de passe</span>
            </button>
          </div>

          {generatedPwd && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase text-emerald-700">
                  Nouveau mot de passe actif
                </div>
                <div className="font-mono font-black text-base text-navy mt-0.5 select-all">
                  {generatedPwd}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(generatedPwd);
                  setCopiedPwd(true);
                  setTimeout(() => setCopiedPwd(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer"
              >
                {copiedPwd ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedPwd ? "Copié" : "Copier"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== ONGLET PÉDAGOGIE ==================== */}
      {activeTab === "pedagogie" && isStudent && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-navy flex items-center gap-2">
              <Award className="w-5 h-5 text-turquoise" />
              Notes &amp; Évaluations de l&apos;élève
            </h2>
            {initialGrades?.overallAverage20 != null && (
              <span className="px-3.5 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-sm font-black text-teal-dark">
                Moyenne : {Number(initialGrades.overallAverage20).toFixed(2)} / 20
              </span>
            )}
          </div>
          {gradesList.length === 0 ? (
            <p className="text-xs text-navy/50 py-6 text-center">Aucune note enregistrée pour cet élève.</p>
          ) : (
            <div className="space-y-2">
              {gradesList.map((g: any, idx: number) => (
                <div
                  key={g.id || idx}
                  className="rounded-2xl border border-navy/10 bg-slate-50 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-black text-navy">
                      {g.assignment?.title || g.title || "Évaluation"}
                    </div>
                    <div className="text-[11px] text-navy/50">
                      {g.assignment?.subject?.name || ""} {g.feedback ? `• ${g.feedback}` : ""}
                    </div>
                  </div>
                  <div className="text-sm font-black text-teal-dark">
                    {g.grade ?? "—"} / {g.assignment?.maxPoints || 20}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "pedagogie" && isProf && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-turquoise" />
            Matières affectées à l&apos;enseignant ({initialTeacherSubjects.length})
          </h2>
          {initialTeacherSubjects.length === 0 ? (
            <p className="text-xs text-navy/50 py-6 text-center">Aucune matière assignée.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {initialTeacherSubjects.map((ts: any) => (
                <div
                  key={ts.id}
                  className="rounded-2xl border border-navy/10 bg-slate-50 p-4 space-y-1"
                >
                  <div className="text-sm font-black text-navy">{ts.subject?.name || "Matière"}</div>
                  <div className="text-[11px] text-navy/50">{ts.subject?.levelCode || ""}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== ONGLET FAMILLE ==================== */}
      {activeTab === "famille" && (isStudent || isParent) && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5 max-w-3xl">
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <Users className="w-5 h-5 text-turquoise" />
            {isStudent ? "Parents rattachés" : "Enfants rattachés"} ({parentLinks.length})
          </h2>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedLinkId}
              onChange={(e) => setSelectedLinkId(e.target.value)}
              className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
            >
              <option value="">
                {isStudent ? "Sélectionner un parent à rattacher..." : "Sélectionner un élève à rattacher..."}
              </option>
              {(isStudent ? allParents : allStudents).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.firstName} {item.lastName} {item.email ? `(${item.email})` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedLinkId || linkingBusy}
              onClick={handleAddLink}
              className="px-4 py-2.5 bg-turquoise hover:bg-teal-dark text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Link2 className="w-4 h-4" />
              <span>Rattacher</span>
            </button>
          </div>

          {parentLinks.length === 0 ? (
            <p className="text-xs text-navy/50 py-4 text-center">Aucun lien familial enregistré.</p>
          ) : (
            <div className="space-y-2.5">
              {parentLinks.map((link: any, idx: number) => {
                const person = isStudent ? link.parent : link.student;
                const personId = isStudent ? link.parentId : link.studentId;
                return (
                  <div
                    key={link.id || idx}
                    className="rounded-2xl border border-navy/10 bg-slate-50 px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <Link
                      href={`/admin/utilisateurs/${personId}`}
                      className="font-bold text-xs text-navy hover:text-teal-dark hover:underline"
                    >
                      {person ? `${person.firstName || ""} ${person.lastName || ""}`.trim() : personId}
                      {person?.email ? ` (${person.email})` : ""}
                    </Link>
                    <button
                      type="button"
                      disabled={linkingBusy}
                      onClick={() => handleRemoveLink(link)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Dissocier</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== ONGLET DOCUMENTS (F02.4) ==================== */}
      {activeTab === "documents" && isStudent && canViewFinance && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-black text-navy flex items-center gap-2">
              <FileText className="w-5 h-5 text-turquoise" />
              Dossier Administratif Permanent (F02.4)
            </h2>
            <p className="text-xs text-navy/60 mt-0.5">
              Pièces d&apos;identité et de scolarité déposées <strong>une seule fois</strong> pour {fullName} (certificat de scolarité, extrait de naissance, photo). Les reçus de paiement sont gérés par inscription dans la caisse.
            </p>
          </div>

          {initialEnrollments.length === 0 ? (
            <p className="text-xs text-navy/50 py-6 text-center">
              Aucune inscription enregistrée pour cet élève.
            </p>
          ) : (
            <EnrollmentDocumentsPanel
              enrollmentId={initialEnrollments[0].id}
              initialDocuments={initialEnrollments.flatMap((e: any) => e.documents || [])}
              token={token}
              actorId={actorId}
              canUpload={false}
              canReview={true}
              mode="identity"
            />
          )}
        </div>
      )}

      {/* ==================== ONGLET INSCRIPTIONS & F02.6 ==================== */}
      {activeTab === "inscriptions" && isStudent && canViewFinance && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-navy flex items-center gap-2">
              <Shield className="w-5 h-5 text-orange" />
              Inscriptions &amp; Statut F02.6 ({initialEnrollments.length})
            </h2>
            <Link
              href="/admin/caisse"
              className="text-xs font-bold text-teal-dark hover:underline"
            >
              Ouvrir la caisse &rarr;
            </Link>
          </div>

          {initialEnrollments.length === 0 ? (
            <p className="text-xs text-navy/50 py-6 text-center">Aucune inscription enregistrée.</p>
          ) : (
            <div className="space-y-3">
              {initialEnrollments.map((enr: any) => (
                <div
                  key={enr.id}
                  className="rounded-2xl border border-navy/10 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-mono font-black text-orange">{enr.reference}</div>
                    <div className="font-bold text-navy mt-0.5">
                      {(enr.items || []).map((i: any) => i.offer?.title).filter(Boolean).join(", ") || "Inscription"}
                    </div>
                    <div className="text-navy/60 mt-0.5">
                      Statut F02.6 : <strong>{enr.accessStatus}</strong>
                    </div>
                  </div>
                  <div className="text-right font-black text-navy">
                    {formatDa(enr.totalAmountDa || 0)}
                    {enr.sessionsRemaining !== undefined && (
                      <div className="text-[11px] text-teal-dark font-bold">
                        {enr.sessionsRemaining} séance(s) restante(s)
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
