"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, FileText, Loader2, Printer, X } from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";

interface ReceiptPrintModalProps {
  enrollmentId: string | null;
  token?: string | null;
  onClose: () => void;
}

const esc = (v: unknown) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("fr-DZ", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const STATUS_LABEL: Record<string, string> = {
  PAYE: "PAYÉ",
  EN_ATTENTE: "EN ATTENTE",
  EN_RETARD: "EN RETARD",
  ANNULE: "ANNULÉ",
};

export default function ReceiptPrintModal({
  enrollmentId,
  token,
  onClose,
}: ReceiptPrintModalProps) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!enrollmentId || !mounted) return null;

  const enrollment = data?.enrollment;
  const discountDa = data?.discountAmountDa ?? enrollment?.discountAmountDa ?? 0;
  const discountReason = data?.discountReason ?? enrollment?.discountReason ?? null;
  const grossDa = enrollment?.totalAmountDa ?? 0;
  const netDa = data?.netTotalDa ?? Math.max(0, grossDa - discountDa);
  const paidDa = data?.paidDa ?? 0;
  const remainingDa = data?.remainingDa ?? Math.max(0, netDa - paidDa);

  const handlePrintStandalonePdf = () => {
    if (!data || !enrollment) return;
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      window.print();
      return;
    }

    const offerRows = (enrollment.items || [])
      .map(
        (it: any) => `
        <tr>
          <td class="mono">${esc(it.offer?.code || "—")}</td>
          <td><strong>${esc(it.offer?.title || "Formation")}</strong></td>
          <td class="center">${esc(it.offer?.sessionsCount || 0)}</td>
          <td class="right bold">${esc(formatDa(it.unitPriceDa || 0))}</td>
        </tr>`
      )
      .join("");

    const paymentRows = (enrollment.payments || [])
      .map(
        (p: any) => `
        <tr>
          <td class="center bold">N°${esc(p.installmentNum)}</td>
          <td>${esc(fmtDate(p.dueDate))}</td>
          <td>${esc(fmtDate(p.paidAt))}</td>
          <td>${esc(p.method || "—")}</td>
          <td class="mono">${esc(p.receiptNumber || "—")}</td>
          <td class="center"><span class="badge ${esc(p.status)}">${esc(STATUS_LABEL[p.status] || p.status)}</span></td>
          <td class="right bold">${esc(formatDa(p.amountDa || 0))}</td>
        </tr>`
      )
      .join("");

    const parentBlock = enrollment.parent
      ? `<div><strong>Parent / Tuteur :</strong> ${esc(enrollment.parent.firstName)} ${esc(enrollment.parent.lastName)}${enrollment.parent.phone ? ` — Tél : ${esc(enrollment.parent.phone)}` : ""}</div>`
      : "";

    const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Facture ${esc(enrollment.reference)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #162632; margin: 0; padding: 28px; font-size: 12px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #162632; padding-bottom: 16px; margin-bottom: 18px; }
    .school-name { font-size: 18px; font-weight: 900; margin-bottom: 4px; }
    .muted { color: #5b6d7c; font-size: 11px; line-height: 1.5; }
    .ref-box { background: #162632; color: #fff; padding: 8px 14px; border-radius: 8px; font-family: monospace; font-weight: 800; font-size: 12px; display: inline-block; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #f4f7f9; border: 1px solid #d9e2e8; border-radius: 10px; padding: 14px; margin-bottom: 20px; }
    .label { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #64748b; margin-bottom: 4px; }
    .section-title { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: .06em; color: #475569; margin: 18px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th { background: #eef3f6; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 8px 10px; border-bottom: 2px solid #cbd5e1; text-align: left; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    .center { text-align: center; } .right { text-align: right; } .bold { font-weight: 800; } .mono { font-family: monospace; font-size: 11px; }
    .badge { padding: 2px 8px; border-radius: 999px; font-size: 9px; font-weight: 900; display: inline-block; }
    .PAYE { background: #d1fae5; color: #065f46; }
    .EN_ATTENTE { background: #fef3c7; color: #92400e; }
    .EN_RETARD { background: #fee2e2; color: #991b1b; }
    .ANNULE { background: #e2e8f0; color: #475569; }
    .summary { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; border-top: 2px solid #162632; padding-top: 14px; margin-top: 18px; }
    .status-pill { font-weight: 900; font-size: 12px; color: ${remainingDa === 0 ? "#047857" : "#b45309"}; }
    .totals { min-width: 280px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
    .totals-row.net { border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 7px 0; margin: 4px 0; font-size: 14px; font-weight: 900; }
    .totals-row.paid { color: #047857; font-weight: 800; }
    .totals-row.rem { color: ${remainingDa === 0 ? "#047857" : "#b91c1c"}; font-weight: 900; }
    .disc { color: #047857; font-weight: 700; }
    .footer { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 11px; color: #64748b; }
    .sig-box { text-align: center; width: 220px; }
    .sig-line { height: 48px; border-bottom: 1px solid #94a3b8; margin-bottom: 6px; }
    @page { size: A4; margin: 12mm; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="school-name">${esc(data.school?.name || "École SoutienPlus")}</div>
      <div class="muted">${esc(data.school?.address || "")}</div>
      <div class="muted">Tél : ${esc(data.school?.phone || "")}</div>
    </div>
    <div style="text-align:right">
      <div class="ref-box">FACTURE / REÇU ${esc(enrollment.reference)}</div>
      <div class="muted" style="margin-top:6px">Émis le : ${esc(fmtDate(data.issuedAt))}</div>
      <div class="muted"><strong>Mode :</strong> ${esc(enrollment.paymentMode || "—")}</div>
    </div>
  </div>

  <div class="grid">
    <div>
      <div class="label">Élève / Apprenant</div>
      <div style="font-size:14px;font-weight:900;margin-bottom:2px">${esc(enrollment.student?.firstName)} ${esc(enrollment.student?.lastName)}</div>
      <div class="mono muted">@${esc(enrollment.student?.pseudo)} • Niveau : ${esc(enrollment.student?.levelCode || "N/A")}</div>
      ${parentBlock}
    </div>
    <div>
      <div class="label">Inscription &amp; Classe</div>
      <div><strong>Statut d'accès :</strong> ${esc(enrollment.accessStatus)}</div>
      ${enrollment.classGroup ? `<div><strong>Classe :</strong> ${esc(enrollment.classGroup.name)}</div>` : ""}
      ${enrollment.student?.phone ? `<div><strong>Tél élève :</strong> ${esc(enrollment.student.phone)}</div>` : ""}
    </div>
  </div>

  <div class="section-title">Détail des Offres Pédagogiques Souscrites</div>
  <table>
    <thead>
      <tr>
        <th>Code</th>
        <th>Intitulé de la formation</th>
        <th class="center">Séances</th>
        <th class="right">Montant (DA)</th>
      </tr>
    </thead>
    <tbody>${offerRows}</tbody>
  </table>

  <div class="section-title">Historique Complet des Paiements &amp; Échéancier (${(enrollment.payments || []).length} tranche(s))</div>
  <table>
    <thead>
      <tr>
        <th class="center">Tranche</th>
        <th>Échéance</th>
        <th>Date paiement</th>
        <th>Mode</th>
        <th>N° Quittance</th>
        <th class="center">Statut</th>
        <th class="right">Montant (DA)</th>
      </tr>
    </thead>
    <tbody>${paymentRows}</tbody>
  </table>

  <div class="summary">
    <div class="status-pill">
      ${remainingDa === 0 ? "✓ DOSSIER INTÉGRALEMENT SOLDÉ" : `⏳ RESTE À RÉGLER : ${esc(formatDa(remainingDa))}`}
    </div>
    <div class="totals">
      <div class="totals-row"><span>Sous-total (brut)</span><strong>${esc(formatDa(grossDa))}</strong></div>
      ${discountDa > 0 ? `<div class="totals-row disc"><span>Remise${discountReason ? ` (${esc(discountReason)})` : ""}</span><span>− ${esc(formatDa(discountDa))}</span></div>` : ""}
      <div class="totals-row net"><span>Net à payer</span><span>${esc(formatDa(netDa))}</span></div>
      <div class="totals-row paid"><span>Total payé</span><span>${esc(formatDa(paidDa))}</span></div>
      <div class="totals-row rem"><span>Reste à payer</span><span>${esc(formatDa(remainingDa))}</span></div>
    </div>
  </div>

  <div class="footer">
    <div>Document officiel généré par École SoutienPlus.<br/>Tous les montants sont exprimés en Dinars Algériens (DA).</div>
    <div class="sig-box"><div class="sig-line"></div>Cachet &amp; Signature de l'École</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return createPortal(
    <div
      data-testid="receipt-pdf-modal"
      className="fixed inset-0 z-[9999] bg-[#1a2e3b]/70 backdrop-blur-xs flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-navy/10 overflow-hidden my-auto max-h-[calc(100vh-3rem)] flex flex-col">
        <div className="px-6 py-4 border-b border-navy/10 flex items-center justify-between bg-[#f4f7f9] shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-sm font-black text-navy">
            <FileText className="w-4 h-4 text-orange" />
            <span>Facture &amp; Reçu Officiel (Dinars Algériens DA)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="print-receipt-pdf-btn"
              onClick={handlePrintStandalonePdf}
              disabled={loading || !data}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white px-4 py-2 text-xs font-black cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimer / Télécharger PDF (A4)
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
          <div className="p-6 sm:p-8 space-y-6 text-xs text-navy overflow-y-auto flex-1">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-navy pb-5">
              <div>
                <div className="text-lg font-black text-navy">{data.school?.name}</div>
                <div className="text-navy/60 mt-0.5">{data.school?.address}</div>
                <div className="text-navy/60">Tél : {data.school?.phone}</div>
              </div>
              <div className="sm:text-right">
                <div className="inline-block rounded-xl bg-navy text-white px-3 py-1.5 font-mono font-black text-xs">
                  FACTURE / REÇU {enrollment?.reference}
                </div>
                <div className="text-navy/60 mt-1.5">
                  Émis le : {fmtDate(data.issuedAt)}
                </div>
                <div className="mt-1 font-bold text-teal-dark">
                  Mode : {enrollment?.paymentMode}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f4f7f9] rounded-2xl p-4 border border-navy/10">
              <div className="space-y-0.5">
                <div className="text-[10px] font-black uppercase text-navy/50">Élève / Apprenant</div>
                <div className="text-sm font-black">
                  {enrollment?.student?.firstName} {enrollment?.student?.lastName}
                </div>
                <div className="font-mono text-navy/60">
                  @{enrollment?.student?.pseudo} • Niveau : {enrollment?.student?.levelCode || "N/A"}
                </div>
                {enrollment?.parent && (
                  <div className="text-navy/70 pt-0.5">
                    Parent : <strong>{enrollment.parent.firstName} {enrollment.parent.lastName}</strong>
                    {enrollment.parent.phone ? ` • ${enrollment.parent.phone}` : ""}
                  </div>
                )}
              </div>
              <div className="space-y-0.5">
                <div className="text-[10px] font-black uppercase text-navy/50">
                  Statut Administratif (F02.6)
                </div>
                <div className="font-mono font-black text-orange">{enrollment?.accessStatus}</div>
                {enrollment?.classGroup && (
                  <div className="text-navy/70">
                    Groupe : <strong>{enrollment.classGroup.name}</strong>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="font-black uppercase text-[10px] tracking-wider text-navy/50 mb-2">
                Détail des Offres Pédagogiques Souscrites
              </div>
              <div className="overflow-x-auto border border-navy/10 rounded-xl">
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
                    {enrollment?.items?.map((it: any) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3 font-mono text-navy/50">{it.offer?.code}</td>
                        <td className="py-2.5 px-3 font-bold">{it.offer?.title}</td>
                        <td className="py-2.5 px-3 text-center font-bold">{it.offer?.sessionsCount || 0}</td>
                        <td className="py-2.5 px-3 text-right font-black">{formatDa(it.unitPriceDa)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div className="font-black uppercase text-[10px] tracking-wider text-navy/50 mb-2">
                Historique Complet des Paiements &amp; Échéancier ({(enrollment?.payments || []).length} tranche(s))
              </div>
              <div className="overflow-x-auto border border-navy/10 rounded-xl">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-navy/10 bg-[#f4f7f9] text-[10px] font-black uppercase text-navy/60">
                      <th className="py-2.5 px-3 text-center">Tranche</th>
                      <th className="py-2.5 px-3">Échéance</th>
                      <th className="py-2.5 px-3">Date paiement</th>
                      <th className="py-2.5 px-3">Mode</th>
                      <th className="py-2.5 px-3">Quittance</th>
                      <th className="py-2.5 px-3 text-center">Statut</th>
                      <th className="py-2.5 px-3 text-right">Montant (DA)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/10">
                    {(enrollment?.payments || []).map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 text-center font-black">N°{p.installmentNum}</td>
                        <td className="py-2.5 px-3">{fmtDate(p.dueDate)}</td>
                        <td className="py-2.5 px-3">{fmtDate(p.paidAt)}</td>
                        <td className="py-2.5 px-3">{p.method || "—"}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">{p.receiptNumber || "—"}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                              p.status === "PAYE"
                                ? "bg-emerald-100 text-emerald-800"
                                : p.status === "EN_RETARD"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {STATUS_LABEL[p.status] || p.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black">{formatDa(p.amountDa)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t-2 border-navy/10 pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="inline-flex items-center gap-2 font-black text-sm">
                <CheckCircle2 className={`w-5 h-5 ${remainingDa === 0 ? "text-emerald-600" : "text-amber-500"}`} />
                <span className={remainingDa === 0 ? "text-emerald-700" : "text-amber-700"}>
                  {remainingDa === 0
                    ? "DOSSIER INTÉGRALEMENT SOLDÉ"
                    : `RESTE À RÉGLER : ${formatDa(remainingDa)}`}
                </span>
              </div>
              <div className="min-w-[260px] space-y-1 text-right">
                <div className="flex justify-between text-navy/60">
                  <span>Sous-total (brut)</span>
                  <strong>{formatDa(grossDa)}</strong>
                </div>
                {discountDa > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Remise{discountReason ? ` (${discountReason})` : ""}</span>
                    <span>− {formatDa(discountDa)}</span>
                  </div>
                )}
                <div className="flex justify-between border-y border-navy/15 py-1.5 text-sm font-black text-navy">
                  <span>Net à payer</span>
                  <span>{formatDa(netDa)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-black">
                  <span>Total payé</span>
                  <span>{formatDa(paidDa)}</span>
                </div>
                <div className={`flex justify-between font-black ${remainingDa === 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  <span>Reste à payer</span>
                  <span>{formatDa(remainingDa)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
