"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";
import { ParentChildInfo } from "@/lib/types";
import ParentChildSelector from "@/components/platform/ParentChildSelector";
import StatCard from "@/components/platform/StatCard";
import ReceiptPrintModal from "@/components/platform/ReceiptPrintModal";
import EnrollmentDocumentsPanel from "@/components/platform/EnrollmentDocumentsPanel";

const PAYMENT_MODES = [
  { value: "COMPTANT", label: "Paiement Comptant (1x)" },
  { value: "ECHEANCIER_2", label: "Échéancier 2 tranches" },
  { value: "ECHEANCIER_3", label: "Échéancier 3 tranches" },
  { value: "ECHEANCIER_4", label: "Échéancier 4 tranches" },
];

const PAYMENT_METHODS = [
  { value: "CARTE", label: "Carte CIB / Edahabia (en ligne)" },
  { value: "VIREMENT", label: "Virement Bancaire / CCP" },
];

const ACCESS_BADGES: Record<string, { label: string; cls: string }> = {
  VALIDE_AUTORISE: { label: "Validé & Autorisé", cls: "bg-emerald-100 text-emerald-800" },
  VALIDE_NON_AUTORISE: { label: "Validé mais Non Autorisé", cls: "bg-amber-100 text-amber-800" },
  NON_VALIDE_AUTORISE: { label: "Dérogation Autorisée", cls: "bg-blue-100 text-sky-900" },
  NON_VALIDE_NON_AUTORISE: { label: "Non Validé & Bloqué", cls: "bg-rose-100 text-rose-800" },
};

interface ParentPaiementsClientViewProps {
  childrenList: ParentChildInfo[];
  parentId: string;
  initialOffers: any[];
  token?: string | null;
}

export default function ParentPaiementsClientView({
  childrenList,
  parentId,
  initialOffers,
  token,
}: ParentPaiementsClientViewProps) {
  const [selectedChildId, setSelectedChildId] = useState<string>(childrenList[0]?.id || "");
  const [accessData, setAccessData] = useState<any>(null);
  const [offers] = useState<any[]>(initialOffers);
  const [tab, setTab] = useState<"dossiers" | "catalogue">("dossiers");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modale souscription d'offre
  const [subscribingOffer, setSubscribingOffer] = useState<any | null>(null);
  const [selectedPayMode, setSelectedPayMode] = useState("COMPTANT");
  const [submittingSub, setSubmittingSub] = useState(false);

  // Modale paiement d'une tranche
  const [payingSchedule, setPayingSchedule] = useState<{ schedule: any; reference: string } | null>(null);
  const [selectedMethod, setSelectedMethod] = useState("CARTE");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadChildAccess = useCallback(
    async (childId: string) => {
      if (!childId || childId.startsWith("d0000000")) {
        setAccessData(null);
        return;
      }
      setLoading(true);
      try {
        const res = await gatewayFetch<any>(
          `/enrollments/student/${encodeURIComponent(childId)}/access`,
          { token, timeoutMs: 4000 }
        );
        setAccessData(res);
      } catch {
        setAccessData(null);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (selectedChildId) {
      loadChildAccess(selectedChildId);
    }
  }, [selectedChildId, loadChildAccess]);

  const handleConfirmPayment = async () => {
    if (!payingSchedule) return;
    setBusyId(payingSchedule.schedule.id);
    try {
      await gatewayFetch(`/payments/${payingSchedule.schedule.id}/pay`, {
        method: "POST",
        token,
        body: JSON.stringify({
          method: selectedMethod,
          recordedById: parentId,
        }),
      });
      setPayingSchedule(null);
      showToast("Paiement enregistré ! Votre quittance officielle PDF est disponible.");
      await loadChildAccess(selectedChildId);
    } catch (err: any) {
      showToast(err?.message || "Erreur lors du paiement.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmSubscribe = async () => {
    if (!subscribingOffer || !selectedChildId) return;
    setSubmittingSub(true);
    try {
      const enr = await gatewayFetch<any>("/enrollments", {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId: selectedChildId,
          parentId,
          offerIds: [subscribingOffer.id],
          paymentMode: selectedPayMode,
        }),
      });
      setSubscribingOffer(null);
      setTab("dossiers");
      showToast(`Inscription ${enr?.reference || ""} créée ! Réglez votre 1re tranche pour activer l'accès.`);
      await loadChildAccess(selectedChildId);
    } catch (err: any) {
      showToast(err?.message || "Impossible de créer l'inscription.");
    } finally {
      setSubmittingSub(false);
    }
  };

  const handleToggleStudentFinance = async () => {
    if (!selectedChildId || !accessData) return;
    const nextVal = !(accessData.canStudentViewFinance !== false);
    setBusyId("finance-toggle");
    try {
      await gatewayFetch(`/users/${encodeURIComponent(selectedChildId)}/finance-visibility`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          canStudentViewFinance: nextVal,
          actorId: parentId,
        }),
      });
      setAccessData((prev: any) => ({ ...prev, canStudentViewFinance: nextVal }));
      showToast(
        nextVal
          ? "Votre enfant peut désormais consulter son état financier."
          : "L'état financier est maintenant masqué pour votre enfant."
      );
    } finally {
      setBusyId(null);
    }
  };

  const activeChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];
  const enrollments: any[] = accessData?.enrollments || [];
  const sessionsTotal = accessData?.sessionsTotal ?? 0;
  const sessionsAttended = accessData?.sessionsAttended ?? 0;
  const sessionsRemaining = accessData?.sessionsRemaining ?? 0;
  const pctRemaining =
    sessionsTotal > 0 ? Math.min(100, Math.round((sessionsRemaining / sessionsTotal) * 100)) : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-navy text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold border border-white/15">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-navy/5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            Offres, Paiements &amp; Quittances (DA)
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Paiements &amp; Formules de mes Enfants
          </h1>
          <p className="text-xs sm:text-sm text-navy/60 mt-0.5">
            Consultez l&apos;offre active, les séances restantes, réglez les échéances et téléchargez vos factures PDF en Dinars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {childrenList.length > 0 && (
            <ParentChildSelector
              childrenList={childrenList}
              selectedChildId={selectedChildId}
              onSelectChild={setSelectedChildId}
              isLoading={loading}
            />
          )}
          <button
            type="button"
            onClick={() => loadChildAccess(selectedChildId)}
            className="p-2.5 rounded-xl bg-white border border-navy/10 hover:bg-slate-50 text-navy cursor-pointer"
            title="Actualiser"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Séances Restantes"
          value={`${sessionsRemaining} / ${sessionsTotal}`}
          subtitle={`${sessionsAttended} séance(s) suivie(s)`}
          icon={CalendarCheck}
          color="turquoise"
        />
        <StatCard
          title="Total Facturé"
          value={formatDa(accessData?.totalAmountDa || 0)}
          subtitle={`${enrollments.length} dossier(s)`}
          icon={Tag}
          color="navy"
        />
        <StatCard
          title="Montant Payé"
          value={formatDa(accessData?.paidDa || 0)}
          subtitle="Quittances validées"
          icon={CheckCircle2}
          color="turquoise"
        />
        <StatCard
          title="Reste à Payer"
          value={formatDa(accessData?.remainingDa || 0)}
          subtitle={accessData?.accessGranted ? "Accès autorisé ✓" : "Validation requise"}
          icon={CreditCard}
          color="orange"
        />
      </div>

      {/* Barre de progression des séances restantes + visibilité finance élève */}
      {accessData && (
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black text-navy">
              <span className="inline-flex items-center gap-1.5">
                {accessData.accessGranted ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                )}
                Progression du forfait de {activeChild?.firstName}
              </span>
              <span className="text-orange">{pctRemaining}% restant</span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#f4f7f9] overflow-hidden border border-navy/5">
              <div
                style={{ width: `${pctRemaining}%` }}
                className={`h-full rounded-full transition-all ${
                  sessionsRemaining <= 2 && sessionsTotal > 0 ? "bg-orange" : "bg-turquoise"
                }`}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={busyId === "finance-toggle"}
            onClick={handleToggleStudentFinance}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#f4f7f9] hover:bg-slate-200 border border-navy/10 px-4 py-2.5 text-xs font-bold text-navy cursor-pointer shrink-0"
          >
            {accessData.canStudentViewFinance !== false ? (
              <>
                <Eye className="w-4 h-4 text-teal-dark" />
                <span>Élève autorisé à voir les tarifs</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 text-amber-600" />
                <span>Tarifs masqués à l&apos;élève</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Onglets */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setTab("dossiers")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
            tab === "dossiers" ? "bg-navy text-white" : "text-navy/70 hover:bg-[#f4f7f9]"
          }`}
        >
          <CreditCard className="w-4 h-4 text-turquoise" />
          <span>Mes Dossiers &amp; Échéanciers ({enrollments.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("catalogue")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
            tab === "catalogue" ? "bg-navy text-white" : "text-navy/70 hover:bg-[#f4f7f9]"
          }`}
        >
          <ShoppingBag className="w-4 h-4 text-orange" />
          <span>Souscrire une nouvelle offre ({offers.length})</span>
        </button>
      </div>

      {tab === "dossiers" ? (
        loading ? (
          <div className="py-12 text-center text-navy/50 text-sm font-bold flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-orange" />
            <span>Chargement des échéanciers...</span>
          </div>
        ) : enrollments.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-navy/10 space-y-3">
            <p className="text-sm font-bold text-navy/70">
              Aucune inscription active pour {activeChild?.firstName || "cet élève"}.
            </p>
            <button
              type="button"
              onClick={() => setTab("catalogue")}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange text-white px-5 py-2.5 text-xs font-black cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Choisir une offre au catalogue</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {enrollments.map((enr) => {
              const badge = ACCESS_BADGES[enr.accessStatus] || ACCESS_BADGES.NON_VALIDE_NON_AUTORISE;
              const enrPaid = (enr.payments || [])
                .filter((p: any) => p.status === "PAYE")
                .reduce((a: number, p: any) => a + (p.amountDa || 0), 0);
              const enrSessions = (enr.items || []).reduce(
                (a: number, i: any) => a + (i.offer?.sessionsCount || 0) * (i.quantity || 1),
                0
              );

              return (
                <div
                  key={enr.id}
                  className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-navy/10">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-orange">
                          {enr.reference}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="rounded-lg bg-teal-50 text-teal-800 px-2 py-0.5 text-[10px] font-bold">
                          {enrSessions} séance(s) incluse(s)
                        </span>
                      </div>
                      <div className="text-sm font-black text-navy">
                        {(enr.items || []).map((i: any) => i.offer?.title).join(" + ")}
                      </div>
                      <div className="text-xs text-navy/60">
                        Total : <strong>{formatDa(enr.totalAmountDa)}</strong>
                        {(enr.discountAmountDa || 0) > 0 && (
                          <>
                            {" "}• Remise :{" "}
                            <strong className="text-emerald-700">
                              −{formatDa(enr.discountAmountDa)}
                              {enr.discountReason ? ` (${enr.discountReason})` : ""}
                            </strong>{" "}• Net à payer :{" "}
                            <strong className="text-orange">
                              {formatDa(Math.max(0, (enr.totalAmountDa || 0) - (enr.discountAmountDa || 0)))}
                            </strong>
                          </>
                        )}{" "}• Payé :{" "}
                        <strong className="text-emerald-700">{formatDa(enrPaid)}</strong> • Mode :{" "}
                        {enr.paymentMode}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReceiptId(enr.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f7f9] hover:bg-slate-200 border border-navy/10 px-4 py-2 text-xs font-black text-navy cursor-pointer self-start lg:self-auto"
                    >
                      <Printer className="w-3.5 h-3.5 text-orange" />
                      <span>Facture / Reçu PDF</span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(enr.payments || []).map((p: any) => {
                      const isPaid = p.status === "PAYE";
                      return (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-4 text-xs flex flex-col justify-between gap-2.5 ${
                            isPaid
                              ? "bg-emerald-50/50 border-emerald-200"
                              : p.status === "EN_RETARD"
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
                              Échéance : {new Date(p.dueDate).toLocaleDateString("fr-DZ")}
                            </div>
                            {p.receiptNumber && (
                              <div className="font-mono text-[10px] text-emerald-800 mt-0.5">
                                {p.receiptNumber}
                              </div>
                            )}
                          </div>

                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-black">
                              <Check className="w-3.5 h-3.5" /> Payé
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() =>
                                setPayingSchedule({ schedule: p, reference: enr.reference })
                              }
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white py-2 px-3 text-[11px] font-black cursor-pointer disabled:opacity-50"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Payer cette tranche</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <EnrollmentDocumentsPanel
                    enrollmentId={enr.id}
                    initialDocuments={enr.documents || []}
                    token={token}
                    actorId={parentId}
                    canUpload={true}
                    canReview={false}
                    mode="payment"
                    onChanged={() => loadChildAccess(selectedChildId)}
                  />
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 text-sky-900 px-2.5 py-0.5 text-[10px] font-black">
                    {offer.levelCode} • {offer.offerKind}
                  </span>
                  <span className="rounded-lg bg-teal-50 text-teal-800 px-2 py-0.5 text-[10px] font-black">
                    {offer.sessionsCount} séance(s)
                  </span>
                </div>
                <h3 className="text-base font-black text-navy">{offer.title}</h3>
                <p className="text-xs text-navy/60 line-clamp-2">{offer.description}</p>
                {offer.scheduleSummary && (
                  <div className="text-[11px] text-navy/60 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-turquoise shrink-0" />
                    <span>{offer.scheduleSummary}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-navy/10 flex items-center justify-between gap-2">
                <div className="text-lg font-black text-orange">{formatDa(offer.priceDa)}</div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPayMode("COMPTANT");
                    setSubscribingOffer(offer);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy hover:bg-navy/90 text-white px-4 py-2 text-xs font-black cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-turquoise" />
                  <span>Inscrire {activeChild?.firstName}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale Paiement d'une tranche */}
      {payingSchedule && (
        <div className="fixed inset-0 z-50 bg-[#1a2e3b]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-navy/10 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-navy/10 pb-3">
              <h3 className="text-base font-black text-navy">
                Régler Tranche N°{payingSchedule.schedule.installmentNum}
              </h3>
              <button
                type="button"
                onClick={() => setPayingSchedule(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#f4f7f9] p-4 border border-navy/10 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase text-navy/50">
                  Dossier {payingSchedule.reference}
                </div>
                <div className="font-black text-navy mt-0.5">
                  Échéance : {new Date(payingSchedule.schedule.dueDate).toLocaleDateString("fr-DZ")}
                </div>
              </div>
              <div className="text-xl font-black text-orange">
                {formatDa(payingSchedule.schedule.amountDa)}
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy mb-1.5">Mode de paiement</label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((m) => (
                  <label
                    key={m.value}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer font-bold ${
                      selectedMethod === m.value
                        ? "border-orange bg-orange/5 text-navy"
                        : "border-navy/10 bg-white text-navy/70"
                    }`}
                  >
                    <input
                      type="radio"
                      name="method"
                      checked={selectedMethod === m.value}
                      onChange={() => setSelectedMethod(m.value)}
                      className="accent-orange"
                    />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-navy/55">
              Pour un paiement en espèces, vous pouvez régler directement au guichet de l&apos;école (l&apos;administration validera votre quittance).
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-navy/10">
              <button
                type="button"
                onClick={() => setPayingSchedule(null)}
                className="px-4 py-2 rounded-xl font-bold text-navy/60 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={busyId === payingSchedule.schedule.id}
                onClick={handleConfirmPayment}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 font-black cursor-pointer disabled:opacity-50"
              >
                {busyId === payingSchedule.schedule.id && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Confirmer le paiement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Souscription d'une offre */}
      {subscribingOffer && (
        <div className="fixed inset-0 z-50 bg-[#1a2e3b]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-navy/10 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-navy/10 pb-3">
              <h3 className="text-base font-black text-navy">Souscrire une nouvelle offre</h3>
              <button
                type="button"
                onClick={() => setSubscribingOffer(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#f4f7f9] p-4 border border-navy/10 space-y-1">
              <div className="font-black text-navy text-sm">{subscribingOffer.title}</div>
              <div className="text-navy/60">
                Pour : <strong>{activeChild?.firstName} {activeChild?.lastName}</strong> •{" "}
                {subscribingOffer.sessionsCount} séance(s)
              </div>
              <div className="text-lg font-black text-orange pt-1">
                {formatDa(subscribingOffer.priceDa)}
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Modalité de règlement</label>
              <select
                value={selectedPayMode}
                onChange={(e) => setSelectedPayMode(e.target.value)}
                className="w-full rounded-xl border border-navy/15 px-3 py-2.5 font-bold bg-white"
              >
                {PAYMENT_MODES.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-navy/10">
              <button
                type="button"
                onClick={() => setSubscribingOffer(null)}
                className="px-4 py-2 rounded-xl font-bold text-navy/60 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={submittingSub}
                onClick={handleConfirmSubscribe}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white px-5 py-2.5 font-black cursor-pointer disabled:opacity-50"
              >
                {submittingSub && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Valider l&apos;inscription</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ReceiptPrintModal enrollmentId={receiptId} token={token} onClose={() => setReceiptId(null)} />
    </div>
  );
}
