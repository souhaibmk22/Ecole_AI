"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";
import StatCard from "@/components/platform/StatCard";
import ReceiptPrintModal from "@/components/platform/ReceiptPrintModal";
import AdminTeacherPayrollPanel from "@/components/platform/AdminTeacherPayrollPanel";
import EnrollmentDocumentsPanel from "@/components/platform/EnrollmentDocumentsPanel";

type AccessStatus =
  | "VALIDE_AUTORISE"
  | "VALIDE_NON_AUTORISE"
  | "NON_VALIDE_AUTORISE"
  | "NON_VALIDE_NON_AUTORISE";

const STATUS_OPTIONS: { value: AccessStatus; label: string; badge: string }[] = [
  { value: "VALIDE_AUTORISE", label: "Validé & Autorisé", badge: "bg-emerald-100 text-emerald-800" },
  { value: "VALIDE_NON_AUTORISE", label: "Validé mais Non Autorisé", badge: "bg-amber-100 text-amber-800" },
  { value: "NON_VALIDE_AUTORISE", label: "Dérogation Autorisée", badge: "bg-blue-100 text-sky-900" },
  { value: "NON_VALIDE_NON_AUTORISE", label: "Non Validé & Bloqué", badge: "bg-rose-100 text-rose-800" },
];

const METHOD_LABELS: Record<string, string> = {
  ESPECES_GUICHET: "Espèces au Guichet (École)",
  CARTE: "Carte CIB / Edahabia",
  VIREMENT: "Virement Bancaire / CCP",
  CHEQUE: "Chèque Bancaire",
};

interface AdminCaisseClientViewProps {
  initialEnrollments: any[];
  initialSummary: any;
  canViewGlobalFinance?: boolean;
  defaultTab?: "guichet" | "finances";
  adminId: string;
  token?: string | null;
}

export default function AdminCaisseClientView({
  initialEnrollments,
  initialSummary,
  canViewGlobalFinance = false,
  defaultTab = "guichet",
  adminId,
  token,
}: AdminCaisseClientViewProps) {
  const [tab, setTab] = useState<"guichet" | "finances" | "teacher-payroll">(
    canViewGlobalFinance ? defaultTab : "guichet"
  );
  const [enrollments, setEnrollments] = useState<any[]>(initialEnrollments);
  const [summary, setSummary] = useState<any>(initialSummary);
  const [overduePage, setOverduePage] = useState(1);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [parentFilter, setParentFilter] = useState<string>("ALL");
  const [paymentMethod, setPaymentMethod] = useState<string>("ESPECES_GUICHET");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [payrollRefreshKey, setPayrollRefreshKey] = useState(0);
  const [expandedEnrollmentId, setExpandedEnrollmentId] = useState<string | null>(null);

  // Modale : Associer un élève à une ou plusieurs offres (POST /enrollments)
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollStudents, setEnrollStudents] = useState<any[]>([]);
  const [enrollOffers, setEnrollOffers] = useState<any[]>([]);
  const [enrollDataLoading, setEnrollDataLoading] = useState(false);
  const [enrollStudentSearch, setEnrollStudentSearch] = useState("");
  const [selectedEnrollStudentId, setSelectedEnrollStudentId] = useState("");
  const [selectedEnrollOfferIds, setSelectedEnrollOfferIds] = useState<string[]>([]);
  const [selectedEnrollPaymentMode, setSelectedEnrollPaymentMode] = useState<
    "COMPTANT" | "MENSUEL" | "TRANCHES_3"
  >("COMPTANT");
  const [creatingEnrollment, setCreatingEnrollment] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const openEnrollModal = async () => {
    setShowEnrollModal(true);
    setEnrollError(null);
    setSelectedEnrollStudentId("");
    setSelectedEnrollOfferIds([]);
    setEnrollStudentSearch("");
    setSelectedEnrollPaymentMode("COMPTANT");
    if (enrollStudents.length === 0 || enrollOffers.length === 0) {
      setEnrollDataLoading(true);
      try {
        const [stRes, ofRes] = await Promise.all([
          gatewayFetch<any[]>("/users?role=ETUDIANT", { token }).catch(() => []),
          gatewayFetch<any[]>("/catalogue/offers", { token }).catch(() => []),
        ]);
        setEnrollStudents(Array.isArray(stRes) ? stRes : []);
        setEnrollOffers(Array.isArray(ofRes) ? ofRes.filter((o) => o.status !== "ARCHIVE") : []);
      } finally {
        setEnrollDataLoading(false);
      }
    }
  };

  const handleCreateManualEnrollment = async () => {
    if (!selectedEnrollStudentId) {
      setEnrollError("Veuillez sélectionner un élève.");
      return;
    }
    if (selectedEnrollOfferIds.length === 0) {
      setEnrollError("Veuillez sélectionner au moins une offre.");
      return;
    }
    setCreatingEnrollment(true);
    setEnrollError(null);
    try {
      const created = await gatewayFetch<any>("/enrollments", {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId: selectedEnrollStudentId,
          offerIds: selectedEnrollOfferIds,
          paymentMode: selectedEnrollPaymentMode,
        }),
      });
      setShowEnrollModal(false);
      await refreshAll();
      if (created?.id) setExpandedEnrollmentId(created.id);
      showToast(`Dossier ${created?.reference || ""} créé ! Vous pouvez maintenant encaisser et autoriser l'accès.`);
    } catch (err: any) {
      setEnrollError(err?.message || "Impossible de créer l'inscription.");
    } finally {
      setCreatingEnrollment(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshAll = useCallback(
    async (nextPage = overduePage) => {
      setLoading(true);
      try {
        const [enr, sum] = await Promise.all([
          gatewayFetch<any[]>("/enrollments", { token }),
          canViewGlobalFinance
            ? gatewayFetch<any>(`/finances/summary?overduePage=${nextPage}&overdueLimit=8`, { token })
            : Promise.resolve(null),
        ]);
        setEnrollments(Array.isArray(enr) ? enr : []);
        if (canViewGlobalFinance) setSummary(sum);
      } finally {
        setLoading(false);
      }
    },
    [overduePage, token]
  );

  useEffect(() => {
    if (canViewGlobalFinance && tab === "finances") {
      gatewayFetch<any>(`/finances/summary?overduePage=${overduePage}&overdueLimit=8`, { token })
        .then(setSummary)
        .catch(() => {});
    }
  }, [canViewGlobalFinance, tab, overduePage, token]);

  const [checkingOverdue, setCheckingOverdue] = useState(false);

  const handleCheckOverdue = async () => {
    setCheckingOverdue(true);
    try {
      const res = await gatewayFetch<{ updatedCount: number; notifiedCount: number }>(
        "/finances/check-overdue",
        {
          method: "POST",
          token,
          body: JSON.stringify({ actorId: adminId }),
        }
      );
      showToast(
        res.updatedCount > 0
          ? `${res.updatedCount} échéance(s) passée(s) en retard — ${res.notifiedCount} famille(s) notifiée(s).`
          : "Aucune nouvelle échéance en retard."
      );
      await refreshAll();
    } catch (err: any) {
      showToast(err?.message || "Erreur lors de la vérification des retards.");
    } finally {
      setCheckingOverdue(false);
    }
  };

  const [discountDrafts, setDiscountDrafts] = useState<Record<string, { amount: string; reason: string }>>({});

  const handleSaveDiscount = async (enrollment: any) => {
    const draft = discountDrafts[enrollment.id] ?? {
      amount: String(enrollment.discountAmountDa || 0),
      reason: enrollment.discountReason || "",
    };
    const amountNum = Math.max(0, Math.min(Number(draft.amount) || 0, enrollment.totalAmountDa || 0));
    setBusyId(`disc-${enrollment.id}`);
    try {
      await gatewayFetch(`/enrollments/${enrollment.id}/discount`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          discountAmountDa: amountNum,
          discountReason: draft.reason.trim() || null,
          adminId,
        }),
      });
      showToast(
        amountNum > 0
          ? `Remise de ${formatDa(amountNum)} appliquée !`
          : "Remise retirée."
      );
      await refreshAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleItemAccessStatusChange = async (
    enrollmentId: string,
    itemId: string,
    accessStatus: AccessStatus
  ) => {
    setBusyId(`item-${itemId}`);
    try {
      await gatewayFetch(`/enrollments/${enrollmentId}/items/${itemId}/access-status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ accessStatus, adminId }),
      });
      showToast("Statut d'accès de l'unité mis à jour !");
      await refreshAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleAccessStatusChange = async (enrollmentId: string, accessStatus: AccessStatus) => {
    setBusyId(enrollmentId);
    try {
      await gatewayFetch(`/enrollments/${enrollmentId}/access-status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          accessStatus,
          adminId,
          note: `Statut mis à jour par l'administration (${accessStatus})`,
        }),
      });
      showToast("Statut d'accès F02.6 mis à jour !");
      await refreshAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePayment = async (scheduleId: string, nextPaid: boolean) => {
    setBusyId(scheduleId);
    try {
      await gatewayFetch(`/payments/${scheduleId}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          status: nextPaid ? "PAYE" : "EN_ATTENTE",
          method: nextPaid ? paymentMethod : undefined,
          recordedById: adminId,
        }),
      });
      showToast(
        nextPaid
          ? "Échéance marquée PAYÉE et quittance générée !"
          : "Échéance remise EN ATTENTE de paiement."
      );
      await refreshAll();
    } finally {
      setBusyId(null);
    }
  };

  const parentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of enrollments) {
      if (e.parent?.id) {
        map.set(
          e.parent.id,
          `${e.parent.firstName || ""} ${e.parent.lastName || ""}`.trim() || e.parent.pseudo || "Parent"
        );
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [enrollments]);

  const independentCount = useMemo(
    () => enrollments.filter((e) => !e.parent?.id).length,
    [enrollments]
  );

  const filteredEnrollments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (statusFilter !== "ALL" && e.accessStatus !== statusFilter) return false;
      if (parentFilter === "PARENTS_ONLY" && !e.parent?.id) return false;
      if (parentFilter === "STUDENTS_ONLY" && Boolean(e.parent?.id)) return false;
      if (
        parentFilter !== "ALL" &&
        parentFilter !== "PARENTS_ONLY" &&
        parentFilter !== "STUDENTS_ONLY" &&
        e.parent?.id !== parentFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${e.reference} ${e.student?.firstName || ""} ${e.student?.lastName || ""} ${e.student?.pseudo || ""} ${e.parent?.firstName || ""} ${e.parent?.lastName || ""} ${(e.items || []).map((i: any) => i.offer?.title).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrollments, search, statusFilter, parentFilter]);

  const selectedParentSummary = useMemo(() => {
    if (parentFilter === "ALL") return null;
    const rows =
      parentFilter === "PARENTS_ONLY"
        ? enrollments.filter((e) => Boolean(e.parent?.id))
        : parentFilter === "STUDENTS_ONLY"
        ? enrollments.filter((e) => !e.parent?.id)
        : enrollments.filter((e) => e.parent?.id === parentFilter);
    const grossDa = rows.reduce((s, e) => s + (e.totalAmountDa || 0), 0);
    const discountDa = rows.reduce((s, e) => s + (e.discountAmountDa || 0), 0);
    const netDa = Math.max(0, grossDa - discountDa);
    const paidDa = rows.reduce((s, e) => s + (e.paidDa || 0), 0);
    const label =
      parentFilter === "PARENTS_ONLY"
        ? "Tous les parents (avec enfants)"
        : parentFilter === "STUDENTS_ONLY"
        ? "Élèves indépendants (sans parent)"
        : parentOptions.find((p) => p.id === parentFilter)?.name || "Parent";
    return {
      count: rows.length,
      name: label,
      grossDa,
      discountDa,
      netDa,
      paidDa,
      remainingDa: Math.max(0, netDa - paidDa),
    };
  }, [parentFilter, enrollments, parentOptions]);

  const totalCollected = summary?.totalCollectedDa ?? enrollments
    .flatMap((e) => e.payments || [])
    .filter((p: any) => p.status === "PAYE")
    .reduce((acc: number, p: any) => acc + (p.amountDa || 0), 0);

  const maxMonthlyExpected = Math.max(
    1,
    ...(summary?.monthlyRevenue?.map((m: any) => m.expectedDa || 0) || [1])
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-navy text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold border border-white/15">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-turquoise/15 text-teal-dark text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            {canViewGlobalFinance ? "Caisse & Trésorerie (Dinars DA)" : "Guichet Opérationnel (Dinars DA)"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            {canViewGlobalFinance && tab === "finances"
              ? "Bilan Financier Global (Direction)"
              : "Guichet Caisse & Matrice F02.6"}
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            {canViewGlobalFinance
              ? "Validez les dossiers, suivez les recettes globales en DA et éditez les factures PDF."
              : "Validez les dossiers, encaissez les échéances au guichet et éditez les reçus PDF (le chiffre d'affaires global est réservé à la Direction)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {tab === "guichet" && (
            <button
              type="button"
              onClick={openEnrollModal}
              className="inline-flex items-center gap-2 rounded-2xl bg-navy hover:bg-navy/90 px-4 py-3 text-xs font-black text-white cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4 text-turquoise" />
              <span>Inscrire à une offre</span>
            </button>
          )}
          {tab !== "teacher-payroll" && (
            <button
              type="button"
              disabled={checkingOverdue}
              onClick={handleCheckOverdue}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 px-4 py-3 text-xs font-black text-amber-900 cursor-pointer disabled:opacity-50"
            >
              {checkingOverdue ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              )}
              <span>Vérifier retards (F13.13)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (tab === "teacher-payroll") {
                setPayrollRefreshKey((k) => k + 1);
              } else {
                refreshAll();
              }
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-white border border-navy/10 hover:bg-slate-50 px-4 py-3 text-xs font-bold text-navy cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Onglets pleine largeur */}
      {canViewGlobalFinance && (
        <div className="flex flex-col sm:flex-row gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-full">
          <button
            type="button"
            onClick={() => setTab("finances")}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              tab === "finances" ? "bg-navy text-white shadow-xs" : "text-navy/70 hover:bg-[#f4f7f9]"
            }`}
          >
            <BarChart3 className="w-4 h-4 text-orange" />
            <span>Bilan Financier &amp; Impayés (DA)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("guichet")}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              tab === "guichet" ? "bg-navy text-white shadow-xs" : "text-navy/70 hover:bg-[#f4f7f9]"
            }`}
          >
            <Shield className="w-4 h-4 text-turquoise" />
            <span>Guichet &amp; Dossiers ({enrollments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("teacher-payroll")}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              tab === "teacher-payroll" ? "bg-navy text-white shadow-xs" : "text-navy/70 hover:bg-[#f4f7f9]"
            }`}
          >
            <Wallet className="w-4 h-4 text-emerald-400" />
            <span>Paie Enseignants (DA)</span>
          </button>
        </div>
      )}

      {canViewGlobalFinance && tab === "teacher-payroll" && (
        <AdminTeacherPayrollPanel token={token} adminId={adminId} refreshKey={payrollRefreshKey} />
      )}

      {/* KPIs globaux : réservés strictement à la Direction */}
      {canViewGlobalFinance && tab !== "teacher-payroll" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Chiffre Facturé"
            value={formatDa(summary?.totalExpectedDa || 0)}
            subtitle={`${enrollments.length} dossier(s)`}
            icon={BarChart3}
            color="navy"
          />
          <StatCard
            title="Recettes Encaissées"
            value={formatDa(totalCollected)}
            subtitle={`Recouvrement : ${summary?.collectionRate || 0}%`}
            icon={TrendingUp}
            color="turquoise"
          />
          <StatCard
            title="À Venir"
            value={formatDa(summary?.totalPendingDa || 0)}
            subtitle="Tranches non échues"
            icon={Wallet}
            color="purple"
          />
          <StatCard
            title="En Retard"
            value={formatDa(summary?.totalOverdueDa || 0)}
            subtitle={`${summary?.overduePayments?.total || 0} tranche(s) échue(s)`}
            icon={AlertTriangle}
            color="orange"
          />
        </div>
      )}

      {tab !== "teacher-payroll" && (tab === "guichet" || !canViewGlobalFinance ? (
        <div className="space-y-4">
          {/* Barre de filtres */}
          <div className="bg-white rounded-3xl p-4 border border-navy/10 shadow-sm flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher référence, élève, pseudo ou offre..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#f4f7f9] border border-navy/10 text-xs font-semibold text-navy outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl bg-[#f4f7f9] border border-navy/10 px-3 py-2.5 text-xs font-bold text-navy cursor-pointer"
            >
              <option value="ALL">Tous statuts F02.6</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={parentFilter}
              onChange={(e) => setParentFilter(e.target.value)}
              className="rounded-xl bg-[#f4f7f9] border border-navy/10 px-3 py-2.5 text-xs font-bold text-navy cursor-pointer"
            >
              <option value="ALL">Tous les payeurs ({enrollments.length})</option>
              <option value="PARENTS_ONLY">👨‍👧 Tous les parents ({enrollments.length - independentCount})</option>
              <option value="STUDENTS_ONLY">🎓 Élèves indépendants ({independentCount})</option>
              {parentOptions.length > 0 && (
                <optgroup label="Parents enregistrés">
                  {parentOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      Parent : {p.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-navy/60">Mode encaissement :</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="rounded-xl bg-[#f4f7f9] border border-navy/10 px-3 py-2.5 text-xs font-bold text-navy cursor-pointer"
              >
                {Object.entries(METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedParentSummary && (
            <div className="bg-gradient-to-r from-navy to-[#1e3547] text-white rounded-3xl p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Bilan Financier — Famille / Parent
                </div>
                <div className="text-lg font-black">{selectedParentSummary.name}</div>
                <div className="text-xs text-white/70">
                  {selectedParentSummary.count} inscription(s) rattachée(s)
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                <div className="bg-white/10 rounded-2xl px-3.5 py-2">
                  <div className="text-[10px] text-white/60 uppercase font-bold">Brut</div>
                  <div className="font-black">{formatDa(selectedParentSummary.grossDa)}</div>
                </div>
                <div className="bg-white/10 rounded-2xl px-3.5 py-2">
                  <div className="text-[10px] text-emerald-300 uppercase font-bold">Remises</div>
                  <div className="font-black text-emerald-300">−{formatDa(selectedParentSummary.discountDa)}</div>
                </div>
                <div className="bg-white/10 rounded-2xl px-3.5 py-2">
                  <div className="text-[10px] text-white/60 uppercase font-bold">Net</div>
                  <div className="font-black">{formatDa(selectedParentSummary.netDa)}</div>
                </div>
                <div className="bg-white/10 rounded-2xl px-3.5 py-2">
                  <div className="text-[10px] text-turquoise uppercase font-bold">Payé</div>
                  <div className="font-black text-turquoise">{formatDa(selectedParentSummary.paidDa)}</div>
                </div>
                <div className="bg-white/10 rounded-2xl px-3.5 py-2">
                  <div className="text-[10px] text-amber-300 uppercase font-bold">Reste</div>
                  <div className="font-black text-amber-300">{formatDa(selectedParentSummary.remainingDa)}</div>
                </div>
              </div>
            </div>
          )}

          {filteredEnrollments.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-navy/10 text-navy/50 text-sm">
              Aucun dossier d&apos;inscription trouvé.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEnrollments.map((enr) => {
                const stBadge = STATUS_OPTIONS.find((s) => s.value === enr.accessStatus);
                const isExpanded = expandedEnrollmentId === enr.id;
                const startDate = enr.createdAt ? new Date(enr.createdAt) : null;
                const paymentDates = (enr.payments || [])
                  .map((p: any) => (p.dueDate ? new Date(p.dueDate).getTime() : 0))
                  .filter((t: number) => t > 0);
                let endDate: Date | null =
                  paymentDates.length > 0 ? new Date(Math.max(...paymentDates)) : null;
                if (startDate && (!endDate || Math.abs(endDate.getTime() - startDate.getTime()) < 86400000)) {
                  const durationDays = (enr.items || []).reduce((max: number, it: any) => {
                    const pt = String(it?.offer?.periodType || it?.offer?.title || "").toUpperCase();
                    if (pt.includes("ANNU") || pt.includes("ANNÉE") || pt.includes("INITIALE")) return Math.max(max, 365);
                    if (pt.includes("SEMEST")) return Math.max(max, 180);
                    if (pt.includes("TRIMEST")) return Math.max(max, 90);
                    if (pt.includes("MENSU") || pt.includes("MOIS")) return Math.max(max, 30);
                    if (pt.includes("HEBDO") || pt.includes("STAGE") || pt.includes("SEMAINE")) return Math.max(max, 7);
                    return max;
                  }, 30);
                  endDate = new Date(startDate.getTime() + durationDays * 86400000);
                }
                const nowMs = Date.now();
                const overduePayments = (enr.payments || []).filter(
                  (p: any) =>
                    p.status !== "PAYE" &&
                    (p.status === "EN_RETARD" || (p.dueDate && new Date(p.dueDate).getTime() < nowMs))
                );
                const overdueAmount = overduePayments.reduce(
                  (sum: number, p: any) => sum + Number(p.amountDa || 0),
                  0
                );
                const maxDaysLate = overduePayments.reduce((max: number, p: any) => {
                  const dueMs = p.dueDate ? new Date(p.dueDate).getTime() : nowMs;
                  const days = Math.max(1, Math.floor((nowMs - dueMs) / 86400000));
                  return Math.max(max, days);
                }, 0);
                return (
                  <div
                    key={enr.id}
                    data-testid={`admin-enrollment-${enr.reference}`}
                    className={`bg-white rounded-3xl p-5 border shadow-sm space-y-4 ${
                      overduePayments.length > 0 ? "border-rose-200" : "border-navy/10"
                    }`}
                  >
                    <div className={`flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${isExpanded ? "pb-4 border-b border-navy/10" : ""}`}>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-black text-orange">
                            {enr.reference}
                          </span>
                          <span className="text-base font-black text-navy">
                            {enr.student?.firstName} {enr.student?.lastName}
                          </span>
                          <span className="text-xs font-mono text-navy/50">
                            @{enr.student?.pseudo} • {enr.student?.levelCode || "N/A"}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${stBadge?.badge || ""}`}>
                            {stBadge?.label}
                          </span>
                          {overduePayments.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-0.5 text-[10px] font-black">
                              <AlertTriangle className="w-3 h-3" />
                              Retard : {overduePayments.length} tranche(s) • {formatDa(overdueAmount)} ({maxDaysLate} j)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-navy/70">
                          <span>
                            Offre : <strong>{(enr.items || []).map((i: any) => i.offer?.title).join(" + ")}</strong>
                          </span>
                          {startDate && endDate && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 text-navy/80 px-2 py-0.5 font-bold">
                              Début : {startDate.toLocaleDateString("fr-DZ")} → Fin : {endDate.toLocaleDateString("fr-DZ")}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 text-teal-800 px-2 py-0.5 font-bold">
                            <CalendarCheck className="w-3.5 h-3.5" />
                            {enr.sessionsRemaining ?? 0} / {enr.sessionsTotal ?? 0} séance(s)
                          </span>
                          <span className="font-black text-navy">
                            Total : {formatDa(enr.totalAmountDa)}
                            {(enr.discountAmountDa || 0) > 0 && (
                              <>
                                {" "}
                                <span className="text-emerald-700">
                                  (− {formatDa(enr.discountAmountDa)}{enr.discountReason ? ` ${enr.discountReason}` : ""})
                                </span>{" "}
                                • Net :{" "}
                                <span className="text-orange">
                                  {formatDa(Math.max(0, (enr.totalAmountDa || 0) - (enr.discountAmountDa || 0)))}
                                </span>
                              </>
                            )}{" "}
                            (Payé :{" "}
                            <span className="text-emerald-700">{formatDa(enr.paidDa || 0)}</span>)
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setReceiptId(enr.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f7f9] hover:bg-slate-200 border border-navy/10 px-3 py-2 text-xs font-bold text-navy cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-orange" />
                          <span>PDF</span>
                        </button>
                        <select
                          aria-label="Statut d'accès F02.6"
                          disabled={busyId === enr.id}
                          value={enr.accessStatus}
                          onChange={(e) =>
                            handleAccessStatusChange(enr.id, e.target.value as AccessStatus)
                          }
                          className="rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-black text-navy cursor-pointer"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setExpandedEnrollmentId(isExpanded ? null : enr.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer transition-colors ${
                            isExpanded
                              ? "bg-navy text-white"
                              : "bg-blue-vlight hover:bg-slate-200 text-navy border border-navy/10"
                          }`}
                        >
                          <span>{isExpanded ? "Masquer" : "Voir plus"}</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                    <div className="space-y-4">
                        {/* Saisie rapide d'une réduction / remise en DA */}
                        <div className="flex flex-wrap items-center gap-2 bg-slate-50/70 rounded-2xl p-3 border border-navy/10">
                          <span className="text-[10px] font-black uppercase text-navy/50 mr-1">Remise :</span>
                          <input
                            type="number"
                            min={0}
                            max={enr.totalAmountDa || 0}
                            placeholder="Remise (DA)"
                            value={
                              discountDrafts[enr.id]?.amount ?? String(enr.discountAmountDa || "")
                            }
                            onChange={(e) =>
                              setDiscountDrafts((prev) => ({
                                ...prev,
                                [enr.id]: {
                                  amount: e.target.value,
                                  reason: prev[enr.id]?.reason ?? enr.discountReason ?? "",
                                },
                              }))
                            }
                            className="w-28 rounded-xl border border-navy/15 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-navy outline-none focus:border-orange"
                          />
                          <input
                            type="text"
                            placeholder="Motif (Fratrie, Bourse...)"
                            value={
                              discountDrafts[enr.id]?.reason ?? (enr.discountReason || "")
                            }
                            onChange={(e) =>
                              setDiscountDrafts((prev) => ({
                                ...prev,
                                [enr.id]: {
                                  amount: prev[enr.id]?.amount ?? String(enr.discountAmountDa || 0),
                                  reason: e.target.value,
                                },
                              }))
                            }
                            className="w-44 rounded-xl border border-navy/15 bg-slate-50 px-2.5 py-1.5 text-[11px] text-navy outline-none focus:border-orange"
                          />
                          <button
                            type="button"
                            disabled={busyId === `disc-${enr.id}`}
                            onClick={() => handleSaveDiscount(enr)}
                            className="rounded-xl bg-navy hover:bg-navy/90 text-white px-3 py-1.5 text-[11px] font-black cursor-pointer disabled:opacity-50"
                          >
                            {busyId === `disc-${enr.id}` ? "..." : "Appliquer remise"}
                          </button>
                        </div>

                    {/* Tranches avec bascule Payé / Non payé */}
                    {(enr.items || []).length > 0 && (
                      <div className="bg-slate-50/80 border border-navy/10 rounded-2xl p-3 space-y-2">
                        <div className="text-[10px] font-black uppercase tracking-wider text-navy/50">
                          Validation par unité (F02.6)
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(enr.items || []).map((it: any) => (
                            <div
                              key={it.id}
                              className="bg-white rounded-xl border border-navy/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-navy truncate">{it.offer?.title || "Unité"}</div>
                                <div className="text-[10px] text-navy/50">{formatDa(it.unitPriceDa || 0)}</div>
                              </div>
                              <select
                                aria-label="Statut d'accès unité"
                                disabled={busyId === `item-${it.id}`}
                                value={it.accessStatus || enr.accessStatus}
                                onChange={(e) =>
                                  handleItemAccessStatusChange(enr.id, it.id, e.target.value as AccessStatus)
                                }
                                className="rounded-lg border border-navy/15 bg-slate-50 px-2 py-1 text-[10px] font-black text-navy cursor-pointer shrink-0"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {(enr.payments || []).map((p: any) => {
                        const isPaid = p.status === "PAYE";
                        const dueDateObj = p.dueDate ? new Date(p.dueDate) : null;
                        const isOverdue =
                          !isPaid &&
                          (p.status === "EN_RETARD" || (dueDateObj !== null && dueDateObj.getTime() < nowMs));
                        const daysLate =
                          isOverdue && dueDateObj
                            ? Math.max(1, Math.floor((nowMs - dueDateObj.getTime()) / 86400000))
                            : 0;
                        return (
                          <div
                            key={p.id}
                            className={`rounded-2xl border p-3.5 text-xs flex flex-col justify-between gap-2.5 ${
                              isPaid
                                ? "bg-emerald-50/50 border-emerald-200"
                                : isOverdue
                                ? "bg-rose-50/50 border-rose-200"
                                : "bg-[#f4f7f9] border-navy/10"
                            }`}
                          >
                            <div>
                              <div className="font-black text-navy flex items-center justify-between">
                                <span>Tranche {p.installmentNum}</span>
                                <span className="text-orange">{formatDa(p.amountDa)}</span>
                              </div>
                              <div className="text-[11px] text-navy/60 mt-0.5">
                                Échéance : {dueDateObj ? dueDateObj.toLocaleDateString("fr-DZ") : "—"}
                              </div>
                              {isOverdue && (
                                <div className="text-[10px] font-black text-rose-700 mt-0.5">
                                  En retard de {daysLate} jour(s)
                                </div>
                              )}
                              {p.receiptNumber && (
                                <div className="font-mono text-[10px] text-emerald-800 mt-0.5">
                                  Quittance {p.receiptNumber}
                                </div>
                              )}
                            </div>

                            {isPaid ? (
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-black">
                                  <Check className="w-3.5 h-3.5" /> PAYÉ
                                </span>
                                <button
                                  type="button"
                                  disabled={busyId === p.id}
                                  onClick={() => handleTogglePayment(p.id, false)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-navy/15 px-2 py-1 text-[10px] font-bold text-navy/70 hover:text-rose-700 cursor-pointer"
                                  title="Annuler le paiement et remettre en attente"
                                >
                                  <RotateCcw className="w-3 h-3" /> Non payé
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleTogglePayment(p.id, true)}
                                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-3 text-[11px] font-black cursor-pointer disabled:opacity-50"
                              >
                                {busyId === p.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <CreditCard className="w-3 h-3" />
                                )}
                                <span>Marquer PAYÉ</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {(() => {
                      const identityDocs = (Array.isArray(enr.documents) ? enr.documents : []).filter(
                        (d: any) => d.docType !== "recu_paiement"
                      );
                      const validCount = identityDocs.filter((d: any) => d.status === "VALIDE" || d.verified).length;
                      const pendingCount = identityDocs.filter((d: any) => (d.status || (d.verified ? "VALIDE" : "EN_ATTENTE")) === "EN_ATTENTE").length;
                      const refusedCount = identityDocs.filter((d: any) => d.status === "REFUSE").length;
                      return (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-navy/10 bg-slate-50/70 px-4 py-2.5 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <FileText className="w-4 h-4 text-turquoise" />
                              <span className="font-black text-navy">Dossier permanent :</span>
                              {identityDocs.length === 0 ? (
                                <span className="text-navy/50 font-semibold">Aucune pièce déposée</span>
                              ) : (
                                <>
                                  {validCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                      {validCount} validée{validCount > 1 ? "s" : ""}
                                    </span>
                                  )}
                                  {pendingCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                      {pendingCount} en attente
                                    </span>
                                  )}
                                  {refusedCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                                      {refusedCount} refusée{refusedCount > 1 ? "s" : ""}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                            {enr.studentId && (
                              <Link
                                href={`/admin/utilisateurs/${encodeURIComponent(enr.studentId)}?tab=documents`}
                                className="text-[11px] font-black text-teal-dark hover:underline whitespace-nowrap"
                              >
                                Voir dans le dossier élève &rarr;
                              </Link>
                            )}
                          </div>

                          <EnrollmentDocumentsPanel
                            enrollmentId={enr.id}
                            initialDocuments={enr.documents || []}
                            token={token}
                            actorId={adminId}
                            canUpload={false}
                            canReview={true}
                            mode="payment"
                            onChanged={() => refreshAll()}
                          />
                        </div>
                      );
                    })()}
                    </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Graphique mensuel + Répartition par mode */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
              <h2 className="text-base font-black text-navy flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-orange" />
                Évolution Mensuelle des Recettes (DA)
              </h2>
              {!summary?.monthlyRevenue?.length ? (
                <p className="text-xs text-navy/50">Aucune recette enregistrée.</p>
              ) : (
                <div className="space-y-3">
                  {summary.monthlyRevenue.map((m: any) => {
                    const pctExp = Math.round((m.expectedDa / maxMonthlyExpected) * 100);
                    const pctCol = Math.round((m.collectedDa / maxMonthlyExpected) * 100);
                    return (
                      <div key={m.monthKey} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between font-bold text-navy">
                          <span className="capitalize">{m.label}</span>
                          <span>
                            <strong className="text-emerald-700">{formatDa(m.collectedDa)}</strong>{" "}
                            <span className="text-navy/40">/ {formatDa(m.expectedDa)}</span>
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#f4f7f9] overflow-hidden relative">
                          <div
                            style={{ width: `${pctExp}%` }}
                            className="h-full bg-blue-200 rounded-full absolute left-0 top-0"
                          />
                          <div
                            style={{ width: `${pctCol}%` }}
                            className="h-full bg-turquoise rounded-full relative"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
              <h2 className="text-base font-black text-navy flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-turquoise" />
                Ventilation par Mode de Règlement
              </h2>
              <div className="space-y-2.5 text-xs">
                {Object.entries(summary?.byMethod || {}).map(([method, amount]) => (
                  <div
                    key={method}
                    className="rounded-2xl border border-navy/10 bg-[#f4f7f9] px-4 py-3 flex items-center justify-between"
                  >
                    <span className="font-bold text-navy">{METHOD_LABELS[method] || method}</span>
                    <span className="font-black text-orange">{formatDa(Number(amount))}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Paiements en retard paginés */}
          <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
            <h2 className="text-base font-black text-navy flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              Échéances &amp; Paiements en Retard ({summary?.overduePayments?.total || 0})
            </h2>

            {!summary?.overduePayments?.items?.length ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-xs font-bold text-emerald-800">
                ✓ Aucun impayé échu actuellement.
              </div>
            ) : (
              <div className="space-y-2.5">
                {summary.overduePayments.items.map((item: any) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-black text-navy">
                        {item.enrollment?.student?.firstName} {item.enrollment?.student?.lastName}{" "}
                        • <span className="font-mono text-orange">{item.enrollment?.reference}</span>
                      </div>
                      <div className="text-navy/60 mt-0.5">
                        Tranche N°{item.installmentNum} — Échéance dépassée :{" "}
                        <strong className="text-rose-700">
                          {new Date(item.dueDate).toLocaleDateString("fr-DZ")}
                        </strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-black text-rose-700">
                        {formatDa(item.amountDa)}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleTogglePayment(item.id, true)}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 font-black cursor-pointer"
                      >
                        Encaisser
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptId(item.enrollmentId)}
                        className="rounded-xl bg-white border border-navy/15 px-3 py-1.5 font-bold text-navy cursor-pointer"
                      >
                        Facture PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(summary?.overduePayments?.totalPages || 1) > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs font-bold">
                <span>
                  Page {summary.overduePayments.page} / {summary.overduePayments.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={overduePage <= 1}
                    onClick={() => setOverduePage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-navy/15 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Précédent
                  </button>
                  <button
                    type="button"
                    disabled={overduePage >= summary.overduePayments.totalPages}
                    onClick={() => setOverduePage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-navy/15 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    Suivant <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}

      <ReceiptPrintModal enrollmentId={receiptId} token={token} onClose={() => setReceiptId(null)} />

      {/* Modale d'inscription manuelle élève → offre(s) */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl border border-navy/10 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-navy/10 pb-4">
              <div>
                <h2 className="text-xl font-black text-navy">Inscrire un élève à une offre</h2>
                <p className="text-xs text-navy/60 mt-0.5">
                  Associez un élève existant à une ou plusieurs offres (DA), puis validez son paiement et son accès F02.6.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-navy/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {enrollDataLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-navy/60 font-bold">
                <Loader2 className="w-4 h-4 animate-spin text-turquoise" />
                <span>Chargement des élèves et offres…</span>
              </div>
            ) : (
              <div className="space-y-4">
                {enrollError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                    {enrollError}
                  </div>
                )}

                {/* 1. Élève */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-navy/70">
                    1. Rechercher &amp; sélectionner l&apos;élève
                  </label>
                  <input
                    type="text"
                    value={enrollStudentSearch}
                    onChange={(e) => setEnrollStudentSearch(e.target.value)}
                    placeholder="Taper un nom, prénom, pseudo ou email..."
                    className="w-full rounded-xl border border-navy/15 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-navy outline-none focus:border-turquoise focus:bg-white"
                  />
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-navy/10 divide-y divide-navy/5">
                    {enrollStudents
                      .filter((st) => {
                        const q = enrollStudentSearch.trim().toLowerCase();
                        if (!q) return true;
                        return `${st.firstName} ${st.lastName} ${st.pseudo || ""} ${st.email || ""}`
                          .toLowerCase()
                          .includes(q);
                      })
                      .slice(0, 15)
                      .map((st) => {
                        const active = selectedEnrollStudentId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setSelectedEnrollStudentId(st.id)}
                            className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                              active ? "bg-teal-50 text-navy font-black" : "hover:bg-slate-50 text-navy/80"
                            }`}
                          >
                            <span>
                              {st.firstName} {st.lastName}{" "}
                              <span className="font-mono text-[11px] text-navy/50">
                                @{st.pseudo} {st.levelCode ? `• ${st.levelCode}` : ""}
                              </span>
                            </span>
                            {active && <Check className="w-4 h-4 text-teal-dark shrink-0" />}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* 2. Offres */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-navy/70">
                    2. Sélectionner une ou plusieurs offres ({selectedEnrollOfferIds.length})
                  </label>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-navy/10 divide-y divide-navy/5">
                    {enrollOffers.map((of) => {
                      const checked = selectedEnrollOfferIds.includes(of.id);
                      return (
                        <label
                          key={of.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                            checked ? "bg-blue-vlight/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedEnrollOfferIds((prev) =>
                                  checked ? prev.filter((id) => id !== of.id) : [...prev, of.id]
                                )
                              }
                              className="rounded border-navy/25 text-navy"
                            />
                            <span className="min-w-0">
                              <span className="font-bold text-navy block truncate">{of.title}</span>
                              <span className="text-[10px] text-navy/50 font-mono">
                                {of.code} {of.levelCode ? `• ${of.levelCode}` : ""}
                              </span>
                            </span>
                          </span>
                          <span className="font-black text-orange shrink-0">
                            {formatDa(of.priceDa || 0)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Mode de paiement */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-navy/70">
                    3. Mode de paiement
                  </label>
                  <select
                    value={selectedEnrollPaymentMode}
                    onChange={(e) => setSelectedEnrollPaymentMode(e.target.value as any)}
                    className="w-full rounded-xl border border-navy/15 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-navy outline-none focus:border-turquoise"
                  >
                    <option value="COMPTANT">Comptant (1 tranche)</option>
                    <option value="TRANCHES_3">3 Tranches</option>
                    <option value="MENSUEL">Mensuel</option>
                  </select>
                </div>

                {/* Total */}
                <div className="flex items-center justify-between pt-3 border-t border-navy/10">
                  <div className="text-xs text-navy/70 font-bold">
                    Total estimé :{" "}
                    <span className="text-base font-black text-orange">
                      {formatDa(
                        enrollOffers
                          .filter((o) => selectedEnrollOfferIds.includes(o.id))
                          .reduce((sum, o) => sum + Number(o.priceDa || 0), 0)
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEnrollModal(false)}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={creatingEnrollment}
                      onClick={handleCreateManualEnrollment}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy hover:bg-navy/90 disabled:opacity-60 text-xs font-black text-white cursor-pointer"
                    >
                      {creatingEnrollment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Créer le dossier</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
