"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CreditCard,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatDa } from "@/lib/api";
import ReceiptPrintModal from "@/components/platform/ReceiptPrintModal";

export interface StudentOfferSummary {
  studentId?: string;
  studentName?: string;
  accessGranted: boolean;
  accessStatus: string;
  canStudentViewFinance?: boolean;
  reason?: string;
  sessionsTotal: number;
  sessionsAttended: number;
  sessionsRemaining: number;
  totalAmountDa: number;
  paidDa: number;
  remainingDa: number;
  activeOffers: Array<{
    enrollmentId: string;
    reference: string;
    title: string;
    sessionsCount: number;
    status: string;
  }>;
}

interface ActiveOfferBannerProps {
  summary: StudentOfferSummary | null;
  viewerRole: "etudiant" | "parent";
  ctaHref?: string;
  ctaLabel?: string;
}

export default function ActiveOfferBanner({
  summary,
  viewerRole,
  ctaHref,
  ctaLabel,
}: ActiveOfferBannerProps) {
  const [receiptId, setReceiptId] = useState<string | null>(null);

  if (!summary) return null;

  const pctUsed =
    summary.sessionsTotal > 0
      ? Math.min(100, Math.round((summary.sessionsAttended / summary.sessionsTotal) * 100))
      : 0;
  const pctRemaining = 100 - pctUsed;
  const showFinance = viewerRole === "parent" || summary.canStudentViewFinance !== false;
  const firstOffer = summary.activeOffers[0];

  return (
    <>
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-navy/10 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Offre active & Statut F02.6 */}
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-turquoise/15 text-teal-dark border border-turquoise/25">
                <Sparkles className="w-3 h-3" />
                Offre actuelle{summary.studentName ? ` • ${summary.studentName}` : ""}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  summary.accessGranted
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {summary.accessGranted ? (
                  <ShieldCheck className="w-3 h-3" />
                ) : (
                  <ShieldAlert className="w-3 h-3" />
                )}
                {summary.accessGranted ? "Accès Autorisé" : "Accès Bloqué (F02.6)"}
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-navy truncate">
              {summary.activeOffers.length > 0
                ? summary.activeOffers.map((o) => o.title).join(" + ")
                : "Aucune formule active"}
            </h3>

            {summary.reason && !summary.accessGranted && (
              <p className="text-xs font-bold text-rose-700">{summary.reason}</p>
            )}
          </div>

          {/* Compteur de séances restantes */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
            <div className="bg-[#f4f7f9] rounded-2xl px-4 py-3 border border-navy/10 min-w-[200px]">
              <div className="flex items-center justify-between text-[11px] font-black text-navy mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck className="w-3.5 h-3.5 text-turquoise" />
                  Séances restantes
                </span>
                <span className="text-base text-orange">
                  {summary.sessionsRemaining}
                  <span className="text-xs text-navy/50 font-bold"> / {summary.sessionsTotal}</span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-navy/10 overflow-hidden">
                <div
                  style={{ width: `${summary.sessionsTotal > 0 ? pctRemaining : 0}%` }}
                  className={`h-full rounded-full transition-all ${
                    summary.sessionsRemaining <= 2 && summary.sessionsTotal > 0
                      ? "bg-orange"
                      : "bg-turquoise"
                  }`}
                />
              </div>
              <div className="text-[10px] font-semibold text-navy/50 mt-1">
                {summary.sessionsAttended} séance(s) effectuée(s)
              </div>
            </div>

            {/* Solde DA */}
            <div className="bg-[#f4f7f9] rounded-2xl px-4 py-3 border border-navy/10 min-w-[165px]">
              <div className="text-[10px] font-black uppercase text-navy/50 flex items-center gap-1">
                {showFinance ? (
                  <CreditCard className="w-3.5 h-3.5 text-orange" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                )}
                Situation financière
              </div>
              {showFinance ? (
                <>
                  <div className="text-sm font-black text-navy mt-0.5">
                    {summary.remainingDa === 0 && summary.totalAmountDa > 0 ? (
                      <span className="text-emerald-700">Soldé ✓</span>
                    ) : (
                      <span className="text-orange">Reste {formatDa(summary.remainingDa)}</span>
                    )}
                  </div>
                  <div className="text-[10px] font-semibold text-navy/55 mt-0.5">
                    Payé : {formatDa(summary.paidDa)} / {formatDa(summary.totalAmountDa)}
                  </div>
                </>
              ) : (
                <div className="text-[11px] font-bold text-amber-800 mt-1">
                  Masqué par le parent
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        {(showFinance && firstOffer) || ctaHref ? (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-navy/10">
            {showFinance && firstOffer && (
              <button
                type="button"
                onClick={() => setReceiptId(firstOffer.enrollmentId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f7f9] hover:bg-slate-200 border border-navy/10 px-3.5 py-2 text-xs font-bold text-navy cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-orange" />
                <span>Facture / Reçu PDF</span>
              </button>
            )}
            {ctaHref && (
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white px-4 py-2 text-xs font-black shadow-sm shadow-orange/20"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>{ctaLabel || "Gérer mes paiements & offres"}</span>
              </Link>
            )}
          </div>
        ) : null}
      </div>

      <ReceiptPrintModal enrollmentId={receiptId} onClose={() => setReceiptId(null)} />
    </>
  );
}
