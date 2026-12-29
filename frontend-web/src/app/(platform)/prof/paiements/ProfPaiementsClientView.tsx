"use client";

import { Wallet, Clock, CheckCircle2, Calendar, FileText } from "lucide-react";
import { formatDa } from "@/lib/api";

interface ProfPaiementsClientViewProps {
  teacherName: string;
  summary: any;
}

const STATUS_STYLE: Record<string, string> = {
  PAYE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  EN_ATTENTE: "bg-amber-50 text-amber-700 border-amber-200",
  EN_RETARD: "bg-red-50 text-red-700 border-red-200",
};

export default function ProfPaiementsClientView({
  teacherName,
  summary,
}: ProfPaiementsClientViewProps) {
  const hourlyRateDa = summary?.hourlyRateDa ?? 1500;
  const currentMonthHours = summary?.currentMonthHours ?? 0;
  const currentMonthEstimatedDa = summary?.currentMonthEstimatedDa ?? 0;
  const totalPaidDa = summary?.totalPaidDa ?? 0;
  const payments: any[] = summary?.payments || [];
  const sessions: any[] = summary?.sessions || [];
  const contractType = summary?.contract?.contractType || "VACATAIRE";

  return (
    <div className="space-y-6 w-full">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
            <Wallet className="w-3.5 h-3.5 text-turquoise" />
            Rémunérations &amp; Honoraires (DA)
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Mes Paiements — {teacherName}
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Calcul basé sur vos séances pointées <strong>PRÉSENT</strong> ou <strong>RETARD</strong> (contrat {contractType} • {formatDa(hourlyRateDa)}/h).
          </p>
        </div>
      </div>

      {/* 3 cartes synthétiques en DA */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-navy/50">Heures effectuées ce mois</span>
            <Clock className="w-4 h-4 text-turquoise" />
          </div>
          <div className="text-3xl font-black text-navy">{currentMonthHours} h</div>
          <p className="text-[11px] text-navy/50">Mois en cours ({summary?.currentMonthKey || "—"})</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-navy/50">Montant estimé / net</span>
            <FileText className="w-4 h-4 text-orange" />
          </div>
          <div className="text-3xl font-black text-orange">{formatDa(currentMonthEstimatedDa)}</div>
          <p className="text-[11px] text-navy/50">Taux : {formatDa(hourlyRateDa)} / heure</p>
        </div>

        <div className="bg-emerald-50/70 rounded-3xl p-5 border border-emerald-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-emerald-700">Total déjà versé</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-800">{formatDa(totalPaidDa)}</div>
          <p className="text-[11px] text-emerald-700/80">Cumul des fiches marquées PAYÉ</p>
        </div>
      </div>

      {/* Historique des fiches de paiement mensuelles */}
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <h2 className="text-base font-black text-navy flex items-center gap-2">
          <Wallet className="w-4 h-4 text-turquoise" />
          Historique des versements ({payments.length})
        </h2>

        {payments.length === 0 ? (
          <p className="text-xs text-navy/50 text-center py-8 bg-slate-50 border border-dashed border-navy/15 rounded-2xl">
            Aucune fiche de paiement mensuelle générée par l&apos;administration pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto border border-navy/10 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                  <th className="py-3 px-4">Période</th>
                  <th className="py-3 px-4 text-center">Heures</th>
                  <th className="py-3 px-4 text-right">Brut</th>
                  <th className="py-3 px-4 text-right">Prime / Retenue</th>
                  <th className="py-3 px-4 text-right">Net (DA)</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Date / Réf</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5 text-xs">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-black text-navy">{p.periodLabel}</td>
                    <td className="py-3 px-4 text-center font-bold">{p.hoursWorked} h</td>
                    <td className="py-3 px-4 text-right">{formatDa(p.grossAmountDa)}</td>
                    <td className="py-3 px-4 text-right">{formatDa(p.bonusOrDeductionDa)}</td>
                    <td className="py-3 px-4 text-right font-black text-navy">{formatDa(p.netAmountDa)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                          STATUS_STYLE[p.status] || "bg-slate-50 text-navy/70 border-navy/10"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-navy/60">
                      {p.paidAt ? new Date(p.paidAt).toLocaleDateString("fr-FR") : "—"}
                      {p.reference ? ` • ${p.reference}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Détail des séances comptabilisées */}
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <h2 className="text-base font-black text-navy flex items-center gap-2">
          <Calendar className="w-4 h-4 text-orange" />
          Détail des séances comptabilisées ({sessions.length})
        </h2>

        {sessions.length === 0 ? (
          <p className="text-xs text-navy/50 text-center py-8 bg-slate-50 border border-dashed border-navy/15 rounded-2xl">
            Aucune séance enregistrée.
          </p>
        ) : (
          <div className="overflow-x-auto border border-navy/10 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                  <th className="py-3 px-4">Séance / Matière</th>
                  <th className="py-3 px-4">Classe</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Durée</th>
                  <th className="py-3 px-4">Présence</th>
                  <th className="py-3 px-4 text-right">Montant estimé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5 text-xs">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-navy">{s.title}</div>
                      <div className="text-[11px] text-navy/50">{s.subjectName}</div>
                    </td>
                    <td className="py-3 px-4 text-navy/70">{s.className}</td>
                    <td className="py-3 px-4 text-navy/70">
                      {s.startTime ? new Date(s.startTime).toLocaleDateString("fr-FR") : "—"}
                    </td>
                    <td className="py-3 px-4 text-center font-bold">{s.durationHours} h</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                          s.isRemunerated
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {s.teacherPresence}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-black text-navy">
                      {s.isRemunerated ? formatDa(s.estimatedDa) : "0 DA"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
