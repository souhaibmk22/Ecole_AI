"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Wallet, Loader2, CheckCircle2, Clock, Plus, Save, Printer, AlertCircle, XCircle, ExternalLink } from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";

export default function AdminTeacherPayrollPanel({
  token,
  adminId,
  refreshKey = 0,
}: {
  token?: string | null;
  adminId?: string;
  refreshKey?: number;
}) {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Formulaire contrat
  const [contractType, setContractType] = useState("VACATAIRE");
  const [hourlyRateDa, setHourlyRateDa] = useState("1500");

  // Formulaire fiche mensuelle
  const [periodLabel, setPeriodLabel] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [hoursWorked, setHoursWorked] = useState("0");
  const [bonusOrDeductionDa, setBonusOrDeductionDa] = useState("0");
  const [note, setNote] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    gatewayFetch<any[]>("/users?role=PROF", { token, timeoutMs: 4000 })
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setTeachers(arr);
        if (arr.length > 0 && !selectedTeacherId) {
          setSelectedTeacherId(arr[0].id);
        }
      })
      .catch(() => setTeachers([]));
  }, [token]);

  const loadSummary = useCallback(async (teacherId: string) => {
    if (!teacherId) return;
    setLoading(true);
    try {
      const data = await gatewayFetch<any>(
        `/scolarite/teachers/${encodeURIComponent(teacherId)}/payroll-summary`,
        { token, timeoutMs: 4000 }
      );
      setSummary(data);
      setContractType(data?.contract?.contractType || "VACATAIRE");
      setHourlyRateDa(String(data?.hourlyRateDa ?? 1500));
      setHoursWorked(String(data?.currentMonthHours ?? 0));
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (selectedTeacherId) loadSummary(selectedTeacherId);
  }, [selectedTeacherId, loadSummary, refreshKey]);

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId) return;
    setSaving(true);
    try {
      await gatewayFetch("/scolarite/teacher-contracts", {
        method: "POST",
        token,
        body: JSON.stringify({
          teacherId: selectedTeacherId,
          contractType,
          hourlyRateDa: Number(hourlyRateDa) || 1500,
        }),
      });
      showToast("Contrat & taux horaire mis à jour !");
      await loadSummary(selectedTeacherId);
    } catch (err: any) {
      alert(err?.message || "Erreur contrat.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId) return;
    setSaving(true);
    try {
      await gatewayFetch("/scolarite/teacher-payments", {
        method: "POST",
        token,
        body: JSON.stringify({
          teacherId: selectedTeacherId,
          periodLabel,
          hoursWorked: Number(hoursWorked) || 0,
          hourlyRateDa: Number(hourlyRateDa) || 1500,
          bonusOrDeductionDa: Number(bonusOrDeductionDa) || 0,
          note: note.trim() || undefined,
          recordedById: adminId,
        }),
      });
      setBonusOrDeductionDa("0");
      setNote("");
      showToast("Fiche de paiement créée !");
      await loadSummary(selectedTeacherId);
    } catch (err: any) {
      alert(err?.message || "Erreur création fiche.");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (paymentId: string) => {
    setSaving(true);
    try {
      await gatewayFetch(`/scolarite/teacher-payments/${paymentId}/pay`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ method: "VIREMENT", recordedById: adminId }),
      });
      showToast("Paiement enseignant marqué PAYÉ !");
      await loadSummary(selectedTeacherId);
    } catch (err: any) {
      alert(err?.message || "Erreur validation paiement.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPayslip = (p: any) => {
    const teacherObj = teachers.find((t) => t.id === selectedTeacherId);
    const teacherName = teacherObj ? `${teacherObj.firstName} ${teacherObj.lastName}` : "Enseignant";
    const esc = (v: unknown) =>
      String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

    const periodSessions: any[] = (summary?.sessions || []).filter(
      (s: any) => !p.periodLabel || s.monthKey === p.periodLabel
    );
    const presentCount = periodSessions.filter((s) => s.teacherPresence === "PRESENT").length;
    const lateCount = periodSessions.filter((s) => s.teacherPresence === "RETARD").length;
    const absentCount = periodSessions.filter((s) => s.teacherPresence === "ABSENT").length;

    const sessionRows =
      periodSessions.length === 0
        ? `<tr><td colspan="5" style="text-align:center;color:#64748b">Aucune séance enregistrée sur cette période.</td></tr>`
        : periodSessions
            .map(
              (s) => `
          <tr>
            <td><strong>${esc(s.title)}</strong><div class="muted">${esc(s.subjectName || "—")}</div></td>
            <td>${esc(s.className || "—")}</td>
            <td>${s.startTime ? new Date(s.startTime).toLocaleDateString("fr-DZ") : "—"}</td>
            <td class="center"><strong>${esc(s.durationHours)} h</strong></td>
            <td class="center"><strong>${esc(s.teacherPresence)}</strong></td>
          </tr>`
            )
            .join("");

    const win = window.open("", "_blank", "width=860,height=680");
    if (!win) return;
    const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Fiche de Paie ${esc(teacherName)} — ${esc(p.periodLabel)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #162632; margin: 0; padding: 30px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #162632; padding-bottom: 16px; margin-bottom: 20px; }
    .title { font-size: 19px; font-weight: 900; }
    .muted { color: #5b6d7c; font-size: 11px; line-height: 1.5; }
    .ref { background: #162632; color: #fff; padding: 8px 14px; border-radius: 8px; font-family: monospace; font-weight: 800; font-size: 12px; display: inline-block; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #f4f7f9; border: 1px solid #d9e2e8; border-radius: 10px; padding: 14px; margin-bottom: 16px; }
    .att-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
    .att-box { border: 1px solid #d9e2e8; border-radius: 8px; padding: 8px 12px; text-align: center; background: #f8fafc; }
    .att-box.ok { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
    .att-box.warn { background: #fffbeb; border-color: #fde68a; color: #92400e; }
    .att-box.ko { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .att-num { font-size: 16px; font-weight: 900; }
    .label { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #64748b; margin-bottom: 4px; }
    .section-title { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: .06em; color: #475569; margin: 16px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 18px; }
    th { background: #eef3f6; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 8px 10px; border-bottom: 2px solid #cbd5e1; text-align: left; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    .center { text-align: center; } .right { text-align: right; } .bold { font-weight: 800; }
    .net-row td { background: #f0fdfa; border-top: 2px solid #0d9488; border-bottom: 2px solid #0d9488; font-size: 14px; font-weight: 900; color: #115e59; }
    .badge { padding: 3px 10px; border-radius: 999px; font-size: 10px; font-weight: 900; display: inline-block; background: ${p.status === "PAYE" ? "#d1fae5;color:#065f46" : "#fef3c7;color:#92400e"}; }
    .sigs { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 12px; border-top: 1px dashed #cbd5e1; }
    .sig { width: 220px; text-align: center; color: #64748b; font-size: 11px; }
    .line { height: 48px; border-bottom: 1px solid #94a3b8; margin-bottom: 6px; }
    @page { size: A4; margin: 12mm; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">École SoutienPlus — Direction Financière</div>
      <div class="muted">Boulevard de la Macta, Sidi Bel Abbès (22000), Algérie</div>
      <div class="muted">Tél : +213 (0) 48 75 10 20</div>
    </div>
    <div style="text-align:right">
      <div class="ref">FICHE DE RÉMUNÉRATION — ${esc(p.periodLabel)}</div>
      <div class="muted" style="margin-top:6px">Émis le : ${new Date().toLocaleDateString("fr-DZ")}</div>
      <div style="margin-top:4px"><span class="badge">${esc(p.status)}</span></div>
    </div>
  </div>
  <div class="grid">
    <div>
      <div class="label">Enseignant</div>
      <div style="font-size:15px;font-weight:900">${esc(teacherName)}</div>
      <div class="muted">${esc(teacherObj?.email || "")}</div>
    </div>
    <div>
      <div class="label">Contrat &amp; Référence</div>
      <div><strong>Type :</strong> ${esc(summary?.contract?.contractType || "VACATAIRE")}</div>
      <div><strong>Référence :</strong> ${esc(p.reference || "—")} • <strong>Mode :</strong> ${esc(p.method || "—")}</div>
      ${p.paidAt ? `<div><strong>Payé le :</strong> ${new Date(p.paidAt).toLocaleDateString("fr-DZ")}</div>` : ""}
    </div>
  </div>

  <div class="section-title">Bilan d'assiduité de la période (${esc(p.periodLabel)})</div>
  <div class="att-grid">
    <div class="att-box ok"><div class="label">Présences</div><div class="att-num">${presentCount}</div></div>
    <div class="att-box warn"><div class="label">Retards</div><div class="att-num">${lateCount}</div></div>
    <div class="att-box ko"><div class="label">Absences (non rémunérées)</div><div class="att-num">${absentCount}</div></div>
  </div>

  <div class="section-title">Calcul de la rémunération</div>
  <table>
    <thead>
      <tr><th>Désignation</th><th class="right">Quantité / Taux</th><th class="right">Montant (DA)</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Heures d'enseignement effectuées</strong><div class="muted">Séances validées PRÉSENT / RETARD (${esc(p.periodLabel)})</div></td>
        <td class="right bold">${esc(p.hoursWorked)} h × ${esc(formatDa(p.hourlyRateDa))}</td>
        <td class="right bold">${esc(formatDa(p.grossAmountDa))}</td>
      </tr>
      <tr>
        <td><strong>Prime / Retenue exceptionnelle</strong>${p.note ? `<div class="muted">${esc(p.note)}</div>` : ""}</td>
        <td class="right">—</td>
        <td class="right bold">${esc(formatDa(p.bonusOrDeductionDa))}</td>
      </tr>
      <tr class="net-row">
        <td colspan="2">NET À PAYER (Dinars Algériens)</td>
        <td class="right">${esc(formatDa(p.netAmountDa))}</td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">Détail des séances de la période (${periodSessions.length})</div>
  <table>
    <thead>
      <tr><th>Séance / Matière</th><th>Classe</th><th>Date</th><th class="center">Durée</th><th class="center">Présence</th></tr>
    </thead>
    <tbody>${sessionRows}</tbody>
  </table>

  <div class="sigs">
    <div class="sig"><div class="line"></div>Signature de l'Enseignant</div>
    <div class="sig"><div class="line"></div>Cachet &amp; Signature de la Direction</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <Wallet className="w-5 h-5 text-turquoise" />
            Contrats &amp; Paiements des Enseignants (DA)
          </h2>
          <p className="text-xs text-navy/60">
            Configurez le taux horaire (DA/h), générez les fiches mensuelles à partir des présences et marquez les versements comme payés.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-black text-navy cursor-pointer min-w-[220px]"
          >
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.firstName} {t.lastName}
              </option>
            ))}
          </select>
          {toast && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl whitespace-nowrap">
              {toast}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-navy/50">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-turquoise" />
          Chargement de la paie...
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {/* Synthèse Assiduité du Professeur sélectionné (Présences / Retards / Absences) + lien direct */}
          {(() => {
            const profSessions: any[] = summary.sessions || [];
            const presentCount = profSessions.filter((s) => s.teacherPresence === "PRESENT").length;
            const lateCount = profSessions.filter((s) => s.teacherPresence === "RETARD").length;
            const absentCount = profSessions.filter((s) => s.teacherPresence === "ABSENT").length;
            return (
              <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
                  <div className="bg-emerald-50/70 rounded-2xl px-4 py-2.5 border border-emerald-200/80 text-center">
                    <div className="text-[10px] font-black uppercase text-emerald-700 flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Présent
                    </div>
                    <div className="text-lg font-black text-emerald-800">{presentCount}</div>
                  </div>
                  <div className="bg-amber-50/70 rounded-2xl px-4 py-2.5 border border-amber-200/80 text-center">
                    <div className="text-[10px] font-black uppercase text-amber-700 flex items-center justify-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Retards
                    </div>
                    <div className="text-lg font-black text-amber-800">{lateCount}</div>
                  </div>
                  <div className="bg-red-50/70 rounded-2xl px-4 py-2.5 border border-red-200/80 text-center">
                    <div className="text-[10px] font-black uppercase text-red-700 flex items-center justify-center gap-1">
                      <XCircle className="w-3 h-3" /> Absences
                    </div>
                    <div className="text-lg font-black text-red-800">{absentCount}</div>
                  </div>
                  <div className="bg-blue-vlight/70 rounded-2xl px-4 py-2.5 border border-navy/10 text-center">
                    <div className="text-[10px] font-black uppercase text-navy/60 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-turquoise" /> Total h
                    </div>
                    <div className="text-lg font-black text-navy">{summary.totalRemuneratedHours ?? 0} h</div>
                  </div>
                </div>
                <Link
                  href={`/admin/utilisateurs/${selectedTeacherId}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy hover:bg-navy/90 text-white text-xs font-black whitespace-nowrap shrink-0"
                >
                  <span>Voir ses présences &amp; PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })()}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contrat & Taux horaire */}
          <form onSubmit={handleSaveContract} className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-navy">Contrat &amp; Taux horaire (DA)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Type de contrat</label>
                <select
                  value={contractType}
                  onChange={(e) => setContractType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                >
                  <option value="VACATAIRE">Vacataire</option>
                  <option value="CDD">CDD</option>
                  <option value="CDI">CDI</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Taux horaire (DA/h)</label>
                <input
                  type="number"
                  min={0}
                  value={hourlyRateDa}
                  onChange={(e) => setHourlyRateDa(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs bg-blue-vlight/50 p-3 rounded-xl">
              <span className="text-navy/70 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-turquoise" />
                Heures ce mois : <strong>{summary.currentMonthHours} h</strong>
              </span>
              <span className="font-black text-orange">
                Estimation : {formatDa(summary.currentMonthEstimatedDa)}
              </span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy/90 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Enregistrer contrat
            </button>
          </form>

          {/* Générer fiche mensuelle */}
          <form onSubmit={handleCreateSlip} className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-navy">Générer une fiche de paiement</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Période</label>
                <input
                  type="text"
                  required
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="2026-12"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Heures</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Prime / Retenue</label>
                <input
                  type="number"
                  value={bonusOrDeductionDa}
                  onChange={(e) => setBonusOrDeductionDa(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note / motif optionnel..."
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Créer la fiche
            </button>
          </form>

          {/* Historique des fiches */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-navy">
              Historique des versements ({summary.payments?.length || 0})
            </h3>
            {(!summary.payments || summary.payments.length === 0) ? (
              <p className="text-xs text-navy/50 text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-navy/15">
                Aucune fiche générée pour cet enseignant.
              </p>
            ) : (
              <div className="overflow-x-auto border border-navy/10 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                      <th className="py-2.5 px-4">Période</th>
                      <th className="py-2.5 px-4 text-center">Heures</th>
                      <th className="py-2.5 px-4 text-right">Net (DA)</th>
                      <th className="py-2.5 px-4">Statut</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/5">
                    {summary.payments.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-black text-navy">{p.periodLabel}</td>
                        <td className="py-2.5 px-4 text-center font-bold">{p.hoursWorked} h</td>
                        <td className="py-2.5 px-4 text-right font-black text-navy">{formatDa(p.netAmountDa)}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                              p.status === "PAYE"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => handlePrintPayslip(p)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy text-[11px] font-black cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 text-orange" /> Fiche PDF
                            </button>
                            {p.status !== "PAYE" ? (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleMarkPaid(p.id)}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Marquer PAYÉ
                              </button>
                            ) : (
                              <span className="text-[11px] text-navy/50 font-mono">{p.reference || "Soldé"}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        </div>
      ) : null}
    </div>
  );
}
