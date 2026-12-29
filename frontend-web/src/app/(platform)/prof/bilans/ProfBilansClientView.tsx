"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { gatewayFetch } from "@/lib/api";
import { Profile } from "@/lib/types";

interface ProfBilansClientViewProps {
  teacher: Profile;
  students: any[];
  subjects: any[];
  initialEvaluations: any[];
  token?: string | null;
}

export default function ProfBilansClientView({
  teacher,
  students,
  subjects,
  initialEvaluations,
  token,
}: ProfBilansClientViewProps) {
  const [tab, setTab] = useState<"bilans" | "avis" | "absence">("bilans");

  // --- Onglet 1 : Bilans pédagogiques ---
  const [studentId, setStudentId] = useState<string>(students[0]?.id || "");
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id || "");
  const [period, setPeriod] = useState("Trimestre 1");
  const [score, setScore] = useState("");
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [savingReport, setSavingReport] = useState(false);
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportErr, setReportErr] = useState<string | null>(null);
  const [studentReports, setStudentReports] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  const loadReportsForStudent = useCallback(
    async (sid: string) => {
      if (!sid) {
        setStudentReports([]);
        return;
      }
      setLoadingReports(true);
      try {
        const res = await gatewayFetch<any[]>(
          `/pedagogie/students/${encodeURIComponent(sid)}/reports`,
          { token, timeoutMs: 3500 }
        );
        setStudentReports(Array.isArray(res) ? res : []);
      } catch {
        setStudentReports([]);
      } finally {
        setLoadingReports(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (studentId) loadReportsForStudent(studentId);
  }, [studentId, loadReportsForStudent]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportMsg(null);
    setReportErr(null);
    if (!studentId || !strengths.trim()) {
      setReportErr("Veuillez choisir un élève et saisir au moins les points forts.");
      return;
    }
    setSavingReport(true);
    try {
      await gatewayFetch("/pedagogie/reports", {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId,
          teacherId: teacher.id,
          subjectId: subjectId || undefined,
          period,
          score: score ? Number(score) : undefined,
          strengths: strengths.trim(),
          weaknesses: weaknesses.trim() || undefined,
          recommendation: recommendation.trim() || undefined,
        }),
      });
      setReportMsg("Bilan publié ! L'élève et ses parents ont été notifiés.");
      setScore("");
      setStrengths("");
      setWeaknesses("");
      setRecommendation("");
      await loadReportsForStudent(studentId);
    } catch (err: any) {
      setReportErr(err?.message || "Erreur lors de la publication du bilan.");
    } finally {
      setSavingReport(false);
    }
  };

  // --- Onglet 2 : Avis reçus ---
  const avgRating =
    initialEvaluations.length > 0
      ? (
          initialEvaluations.reduce((acc, ev) => acc + Number(ev.rating || 0), 0) /
          initialEvaluations.length
        ).toFixed(1)
      : null;

  // --- Onglet 3 : Déclaration urgente d'absence / retard ---
  const [absKind, setAbsKind] = useState<"RETARD" | "ABSENT">("RETARD");
  const [absDate, setAbsDate] = useState(new Date().toISOString().slice(0, 10));
  const [absDelay, setAbsDelay] = useState("15");
  const [absReason, setAbsReason] = useState("");
  const [sendingAbs, setSendingAbs] = useState(false);
  const [absMsg, setAbsMsg] = useState<string | null>(null);
  const [absErr, setAbsErr] = useState<string | null>(null);

  const handleSubmitAbsence = async (e: React.FormEvent) => {
    e.preventDefault();
    setAbsMsg(null);
    setAbsErr(null);
    if (!absReason.trim()) {
      setAbsErr("Veuillez préciser le motif.");
      return;
    }
    setSendingAbs(true);
    try {
      const res = await gatewayFetch<{ message?: string }>("/scolarite/teacher-absence-alert", {
        method: "POST",
        token,
        body: JSON.stringify({
          teacherId: teacher.id,
          kind: absKind,
          date: absDate,
          estimatedDelayMinutes: absKind === "RETARD" ? Number(absDelay || 0) : undefined,
          reason: absReason.trim(),
        }),
      });
      setAbsMsg(
        res?.message ||
          "Alerte transmise en temps réel à la Vie Scolaire et à l'Administration."
      );
      setAbsReason("");
    } catch (err: any) {
      setAbsErr(err?.message || "Impossible d'envoyer la déclaration.");
    } finally {
      setSendingAbs(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
          <Award className="w-3.5 h-3.5 text-turquoise" />
          Espace Enseignant
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
          Bilans Pédagogiques, Avis &amp; Absence Urgente
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Publiez les bilans de progression de vos élèves, consultez les évaluations reçues et prévenez la Vie Scolaire en cas d&apos;imprévu.
        </p>
      </div>

      {/* Onglets */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => setTab("bilans")}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
            tab === "bilans" ? "bg-white text-navy shadow-sm" : "text-navy/60 hover:text-navy"
          }`}
        >
          <Sparkles className="w-4 h-4 text-turquoise" />
          1. Bilans Pédagogiques
        </button>
        <button
          type="button"
          onClick={() => setTab("avis")}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
            tab === "avis" ? "bg-white text-navy shadow-sm" : "text-navy/60 hover:text-navy"
          }`}
        >
          <Star className="w-4 h-4 text-amber-500" />
          2. Avis reçus ({initialEvaluations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("absence")}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
            tab === "absence" ? "bg-rose-600 text-white shadow-sm" : "text-rose-700 hover:bg-rose-50"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          3. Absence / Retard urgent
        </button>
      </div>

      {/* ONGLET 1 : BILANS */}
      {tab === "bilans" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmitReport}
            className="lg:col-span-6 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
          >
            <h2 className="text-base font-black text-navy">Publier un nouveau bilan</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                  Élève *
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {`${s.firstName || ""} ${s.lastName || ""}`.trim() || s.pseudo}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                  Matière
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
                >
                  <option value="">Général</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                  Période
                </label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
                >
                  <option value="Trimestre 1">Trimestre 1</option>
                  <option value="Trimestre 2">Trimestre 2</option>
                  <option value="Trimestre 3">Trimestre 3</option>
                  <option value="Bilan intermédiaire">Bilan intermédiaire</option>
                  <option value="Évaluation initiale">Évaluation initiale</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                  Note /20 (optionnel)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="Ex: 15.5"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                Points forts *
              </label>
              <textarea
                required
                rows={2}
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                placeholder="Ex: Bonne participation, maîtrise des suites numériques..."
                className="w-full px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:bg-white focus:border-turquoise"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                Points à améliorer
              </label>
              <textarea
                rows={2}
                value={weaknesses}
                onChange={(e) => setWeaknesses(e.target.value)}
                placeholder="Ex: Rédaction des démonstrations par récurrence..."
                className="w-full px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:bg-white focus:border-turquoise"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                Recommandation
              </label>
              <textarea
                rows={2}
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                placeholder="Ex: Revoir la fiche pré-séance n°2 et faire 3 exercices d'application."
                className="w-full px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:bg-white focus:border-turquoise"
              />
            </div>

            {reportMsg && (
              <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                {reportMsg}
              </div>
            )}
            {reportErr && (
              <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {reportErr}
              </div>
            )}

            <button
              type="submit"
              disabled={savingReport}
              className="w-full py-2.5 px-4 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Publier le bilan</span>
            </button>
          </form>

          <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
            <h2 className="text-base font-black text-navy">
              Bilans publiés pour cet élève ({studentReports.length})
            </h2>
            {loadingReports ? (
              <div className="py-10 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-turquoise mx-auto" />
              </div>
            ) : studentReports.length === 0 ? (
              <p className="text-xs text-navy/50 py-8 text-center">
                Aucun bilan encore enregistré pour cet élève.
              </p>
            ) : (
              <div className="space-y-3">
                {studentReports.map((ev: any) => (
                  <div key={ev.id} className="rounded-2xl border border-navy/10 bg-slate-50/70 p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-navy text-white text-[10px] font-black">
                        {ev.period}
                      </span>
                      {ev.score !== null && ev.score !== undefined && (
                        <span className="font-mono font-black text-emerald-700">{ev.score}/20</span>
                      )}
                    </div>
                    <div className="font-bold text-navy/70">{ev.subject?.name || "Général"}</div>
                    <p className="text-navy/85">
                      <strong className="text-emerald-700">Points forts :</strong> {ev.strengths}
                    </p>
                    {ev.weaknesses && (
                      <p className="text-navy/85">
                        <strong className="text-amber-700">À améliorer :</strong> {ev.weaknesses}
                      </p>
                    )}
                    {ev.recommendation && (
                      <p className="text-navy/85">
                        <strong className="text-teal-dark">Recommandation :</strong> {ev.recommendation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONGLET 2 : AVIS REÇUS */}
      {tab === "avis" && (
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-black text-navy">
              Avis &amp; évaluations des élèves ({initialEvaluations.length})
            </h2>
            {avgRating && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {avgRating} / 5
              </span>
            )}
          </div>
          {initialEvaluations.length === 0 ? (
            <p className="text-xs text-navy/50 py-8 text-center">
              Aucun avis ou évaluation reçu pour le moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {initialEvaluations.map((ev: any) => (
                <div key={ev.id} className="rounded-2xl border border-navy/10 bg-slate-50/70 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-navy">{ev.subject?.name || "Cours"}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500 font-black">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {ev.rating}/5
                    </span>
                  </div>
                  {ev.comment && <p className="text-navy/80">{ev.comment}</p>}
                  <div className="text-[10px] text-navy/45">
                    {ev.createdAt ? new Date(ev.createdAt).toLocaleDateString("fr-FR") : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 3 : DÉCLARATION URGENTE D'ABSENCE / RETARD */}
      {tab === "absence" && (
        <form
          onSubmit={handleSubmitAbsence}
          className="bg-white rounded-3xl p-6 border border-rose-200 shadow-sm space-y-4 max-w-2xl"
        >
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-base font-black">
              Déclaration urgente d&apos;absence ou de retard
            </h2>
          </div>
          <p className="text-xs text-navy/60">
            Envoie immédiatement une <strong>alerte temps réel</strong> à la Vie Scolaire, à l&apos;Administration et à la Direction pour réorganiser la séance si nécessaire.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                Type
              </label>
              <select
                value={absKind}
                onChange={(e) => setAbsKind(e.target.value as "RETARD" | "ABSENT")}
                className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer"
              >
                <option value="RETARD">Retard</option>
                <option value="ABSENT">Absence</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                Date
              </label>
              <input
                type="date"
                value={absDate}
                onChange={(e) => setAbsDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none"
              />
            </div>
            {absKind === "RETARD" && (
              <div>
                <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
                  Retard estimé (min)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={absDelay}
                  onChange={(e) => setAbsDelay(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">
              Motif *
            </label>
            <textarea
              required
              rows={3}
              value={absReason}
              onChange={(e) => setAbsReason(e.target.value)}
              placeholder="Ex: Empêchement médical, trafic important, panne véhicule..."
              className="w-full px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy outline-none focus:bg-white focus:border-rose-400"
            />
          </div>

          {absMsg && (
            <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              {absMsg}
            </div>
          )}
          {absErr && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {absErr}
            </div>
          )}

          <button
            type="submit"
            disabled={sendingAbs}
            className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {sendingAbs ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
            <span>Envoyer l&apos;alerte urgente</span>
          </button>
        </form>
      )}
    </div>
  );
}
