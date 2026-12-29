"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Lock, Printer, ShieldAlert } from "lucide-react";
import { formatDa } from "@/lib/api";
import { Profile } from "@/lib/types";
import ReceiptPrintModal from "@/components/platform/ReceiptPrintModal";

export default function EtudiantFinancesClientView({
  student,
  accessData,
  token,
}: {
  student: Profile;
  accessData: any;
  token?: string | null;
}) {
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const canView =
    accessData?.canStudentViewFinance === true ||
    (student as any).canStudentViewFinance === true;
  const enrollments: any[] = Array.isArray(accessData?.enrollments)
    ? accessData.enrollments
    : [];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
          <CreditCard className="w-3.5 h-3.5 text-turquoise" />
          Espace Élève • Dinars (DA)
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
          Mon État Financier
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Suivi de vos offres actives, échéances de paiement et factures PDF.
        </p>
      </div>

      {!canView ? (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-black text-amber-900">
            Consultation financière réservée au parent
          </h2>
          <p className="text-xs text-amber-800 max-w-md mx-auto">
            Conformément au règlement de l&apos;école, l&apos;accès à l&apos;état financier n&apos;est visible par l&apos;élève que si son parent (ou l&apos;administration pour un élève autonome) active cette autorisation.
          </p>
        </div>
      ) : enrollments.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-navy/10 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-navy/25 mx-auto" />
          <p className="text-sm font-bold text-navy/70">Aucune inscription enregistrée</p>
        </div>
      ) : (
        <div className="space-y-4">
          {enrollments.map((enr: any) => {
            const paidTotal = (enr.payments || [])
              .filter((p: any) => p.status === "PAYE")
              .reduce((acc: number, p: any) => acc + (p.amountDa || 0), 0);
            return (
              <div
                key={enr.id}
                className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-black text-orange">{enr.reference}</div>
                    <h2 className="text-base font-black text-navy mt-0.5">
                      {(enr.items || []).map((i: any) => i.offer?.title).filter(Boolean).join(", ") ||
                        "Inscription"}
                    </h2>
                    <div className="text-xs text-navy/60 mt-1">
                      Total : <strong>{formatDa(enr.totalAmountDa || 0)}</strong> • Payé :{" "}
                      <strong className="text-emerald-700">{formatDa(paidTotal)}</strong>
                      {enr.sessionsRemaining !== undefined && (
                        <>
                          {" "}
                          •{" "}
                          <strong className="text-teal-dark">
                            {enr.sessionsRemaining} séance(s) restante(s)
                          </strong>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptId(enr.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-vlight hover:bg-blue-100 border border-navy/10 text-xs font-black text-navy cursor-pointer self-start sm:self-auto"
                  >
                    <Printer className="w-3.5 h-3.5 text-orange" />
                    Facture / Reçu PDF
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(enr.payments || []).map((p: any) => {
                    const isPaid = p.status === "PAYE";
                    return (
                      <div
                        key={p.id}
                        className={`rounded-2xl border p-3.5 text-xs ${
                          isPaid
                            ? "bg-emerald-50/50 border-emerald-200"
                            : p.status === "EN_RETARD"
                            ? "bg-rose-50/50 border-rose-200"
                            : "bg-slate-50 border-navy/10"
                        }`}
                      >
                        <div className="flex items-center justify-between font-black text-navy">
                          <span>Tranche {p.installmentNum}</span>
                          <span className="text-orange">{formatDa(p.amountDa)}</span>
                        </div>
                        <div className="text-[11px] text-navy/60 mt-0.5">
                          Échéance : {new Date(p.dueDate).toLocaleDateString("fr-DZ")}
                        </div>
                        <div className="mt-2 font-bold">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Payé
                            </span>
                          ) : p.status === "EN_RETARD" ? (
                            <span className="text-rose-700">En retard</span>
                          ) : (
                            <span className="text-amber-700">En attente</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReceiptPrintModal enrollmentId={receiptId} token={token} onClose={() => setReceiptId(null)} />
    </div>
  );
}
