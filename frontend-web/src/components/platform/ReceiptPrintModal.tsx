"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Loader2, Printer, X } from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";

interface ReceiptPrintModalProps {
  enrollmentId: string | null;
  token?: string | null;
  onClose: () => void;
}

export default function ReceiptPrintModal({
  enrollmentId,
  token,
  onClose,
}: ReceiptPrintModalProps) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enrollmentId) return;
    setLoading(true);
    setError(null);
    setData(null);
    gatewayFetch(`/enrollments/${enrollmentId}/receipt`, { token, timeoutMs: 8000 })
      .then(setData)
      .catch((err) => setError(err?.message || "Impossible de charger la facture."))
      .finally(() => setLoading(false));
  }, [enrollmentId, token]);

  if (!enrollmentId) return null;

  return (
    <div
      data-testid="receipt-pdf-modal"
      className="fixed inset-0 z-50 bg-[#1a2e3b]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-navy/10 overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-navy/10 flex items-center justify-between bg-[#f4f7f9] print:hidden">
          <div className="flex items-center gap-2 text-sm font-black text-navy">
            <FileText className="w-4 h-4 text-orange" />
            <span>Facture &amp; Reçu Officiel (Dinars Algériens DA)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="print-receipt-pdf-btn"
              onClick={() => window.print()}
              disabled={loading || !data}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white px-4 py-2 text-xs font-black cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" /> Télécharger / Imprimer PDF
            </button>
            <button
              type="button"
              data-testid="close-receipt-modal-btn"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200 text-navy/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-14 text-center text-navy/60 flex items-center justify-center gap-2 text-sm font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-orange" />
            <span>Génération de la facture en Dinars (DA)...</span>
          </div>
        ) : error || !data ? (
          <div className="p-12 text-center text-rose-600 text-sm font-bold">
            {error || "Facture introuvable."}
          </div>
        ) : (
          <div className="p-8 space-y-6 text-xs text-navy">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-navy pb-5">
              <div>
                <div className="text-lg font-black text-navy">{data.school?.name}</div>
                <div className="text-navy/60 mt-0.5">{data.school?.address}</div>
                <div className="text-navy/60">Tél : {data.school?.phone}</div>
              </div>
              <div className="sm:text-right">
                <div className="inline-block rounded-xl bg-navy text-white px-3 py-1.5 font-mono font-black text-xs">
                  FACTURE / REÇU {data.enrollment?.reference}
                </div>
                <div className="text-navy/60 mt-1.5">
                  Émis le : {new Date(data.issuedAt).toLocaleDateString("fr-DZ")}
                </div>
                <div className="mt-1 font-bold text-teal-dark">
                  Mode : {data.enrollment?.paymentMode}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f4f7f9] rounded-2xl p-4 border border-navy/10">
              <div>
                <div className="text-[10px] font-black uppercase text-navy/50">Élève / Apprenant</div>
                <div className="text-sm font-black mt-0.5">
                  {data.enrollment?.student?.firstName} {data.enrollment?.student?.lastName}
                </div>
                <div className="font-mono text-navy/60">@{data.enrollment?.student?.pseudo}</div>
                <div className="text-navy/60">
                  Niveau : {data.enrollment?.student?.levelCode || "N/A"} •{" "}
                  {data.enrollment?.student?.schoolOrigin || "Sidi Bel Abbès"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-black uppercase text-navy/50">
                  Statut Administratif (F02.6)
                </div>
                <div className="font-mono font-black text-orange mt-0.5">
                  {data.enrollment?.accessStatus}
                </div>
                {data.enrollment?.classGroup && (
                  <div className="text-navy/70 mt-1">
                    Groupe : <strong>{data.enrollment.classGroup.name}</strong>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="font-black uppercase text-[10px] tracking-wider text-navy/50 mb-2">
                Détail des Offres Pédagogiques Souscrites
              </div>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-navy/10 bg-[#f4f7f9] text-[11px] font-black">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Intitulé de la formation</th>
                    <th className="py-2.5 px-3 text-center">Séances</th>
                    <th className="py-2.5 px-3 text-right">Montant (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {data.enrollment?.items?.map((it: any) => (
                    <tr key={it.id}>
                      <td className="py-2.5 px-3 font-mono text-navy/50">{it.offer?.code}</td>
                      <td className="py-2.5 px-3 font-bold">{it.offer?.title}</td>
                      <td className="py-2.5 px-3 text-center font-bold">
                        {it.offer?.sessionsCount || 0}
                      </td>
                      <td className="py-2.5 px-3 text-right font-black">{formatDa(it.unitPriceDa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div className="font-black uppercase text-[10px] tracking-wider text-navy/50 mb-2">
                Échéancier &amp; Quittances de Caisse
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {data.enrollment?.payments?.map((p: any) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-navy/10 p-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-black">
                        Tranche N°{p.installmentNum} — {formatDa(p.amountDa)}
                      </div>
                      <div className="text-[11px] text-navy/50">
                        Échéance : {new Date(p.dueDate).toLocaleDateString("fr-DZ")}
                        {p.receiptNumber ? ` • Quittance ${p.receiptNumber}` : ""}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                        p.status === "PAYE"
                          ? "bg-emerald-100 text-emerald-800"
                          : p.status === "EN_RETARD"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t-2 border-navy/10 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 text-emerald-700 font-black">
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  {data.remainingDa === 0
                    ? "DOSSIER INTÉGRALEMENT SOLDÉ"
                    : `ACOMPTE ENCAISSÉ — RESTE À RÉGLER : ${formatDa(data.remainingDa)}`}
                </span>
              </div>
              <div className="text-right space-y-0.5">
                <div className="text-navy/60">
                  Total Facturé : <strong>{formatDa(data.enrollment?.totalAmountDa)}</strong>
                </div>
                <div className="text-sm font-black text-emerald-700">
                  Total Payé : {formatDa(data.paidDa)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
