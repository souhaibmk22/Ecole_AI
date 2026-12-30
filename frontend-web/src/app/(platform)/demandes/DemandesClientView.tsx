"use client";

import { useState } from "react";
import { BookOpen, Calendar, Star, CheckCircle2, Loader2, Send, Clock, AlertCircle } from "lucide-react";
import {
  createPrivateRequestAction,
  createAppointmentAction,
  createEvaluationAction,
} from "./actions";

const REQ_BADGE: Record<string, string> = {
  EN_ATTENTE: "bg-amber-50 text-amber-800 border-amber-200",
  ACCEPTEE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CONFIRME: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REFUSEE: "bg-red-50 text-red-700 border-red-200",
  ANNULE: "bg-red-50 text-red-700 border-red-200",
};

export default function DemandesClientView({
  subjects,
  teachers,
  initialRequests,
  initialAppointments,
  initialEvaluations,
}: {
  subjects: Array<{ id: string; name: string }>;
  teachers: Array<{ id: string; firstName: string; lastName: string }>;
  initialRequests: any[];
  initialAppointments: any[];
  initialEvaluations: any[];
}) {
  const [tab, setTab] = useState<"cours" | "rdv" | "eval">("cours");
  const [requests, setRequests] = useState<any[]>(initialRequests);
  const [appointments, setAppointments] = useState<any[]>(initialAppointments);
  const [evaluations, setEvaluations] = useState<any[]>(initialEvaluations);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Form: Cours particulier
  const [subjectName, setSubjectName] = useState(subjects[0]?.name || "");
  const [teacherId, setTeacherId] = useState("");
  const [objective, setObjective] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("16:00");
  const [hoursCount, setHoursCount] = useState(2);
  const [notes, setNotes] = useState("");

  // Form: RDV
  const [rdvSubject, setRdvSubject] = useState("");
  const [rdvDate, setRdvDate] = useState("");
  const [rdvTime, setRdvTime] = useState("10:00");
  const [rdvMessage, setRdvMessage] = useState("");

  const formatSlot = (dateStr: string, timeStr: string) => {
    if (!dateStr) return timeStr;
    try {
      const d = new Date(`${dateStr}T${timeStr || "00:00"}:00`);
      const label = d.toLocaleDateString("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return `${label} à ${timeStr}`;
    } catch {
      return `${dateStr} à ${timeStr}`;
    }
  };

  // Form: Evaluation
  const [evalSubjectId, setEvalSubjectId] = useState(subjects[0]?.id || "");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const notify = (msg: string) => {
    setErr(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
          Demandes, Rendez-vous &amp; Évaluations
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Demandez un cours particulier, prenez rendez-vous avec l&apos;administration ou évaluez vos cours.
        </p>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}
      {err && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{err}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-full">
        {[
          { id: "cours", label: `Cours particulier (${requests.length})`, icon: BookOpen },
          { id: "rdv", label: `Rendez-vous Admin (${appointments.length})`, icon: Calendar },
          { id: "eval", label: `Évaluer un cours (${evaluations.length})`, icon: Star },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                active ? "bg-navy text-white shadow-xs" : "text-navy/65 hover:bg-blue-vlight"
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? "text-turquoise" : "text-navy/40"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "cours" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const res = await createPrivateRequestAction({
                subjectName,
                teacherId: teacherId || undefined,
                objective,
                preferredDate: formatSlot(preferredDate, preferredTime),
                hoursCount,
                notes,
              });
              setBusy(false);
              if (res.success && res.data) {
                setRequests((p) => [res.data, ...p]);
                setObjective("");
                setPreferredDate("");
                setNotes("");
                notify("Demande de cours particulier envoyée à l'administration.");
              } else {
                setErr(res.error || "Erreur lors de l'envoi.");
              }
            }}
            className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3.5"
          >
            <h2 className="text-base font-black text-navy">Nouvelle demande de cours particulier</h2>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Matière</label>
              <input
                list="subjects-list"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Ex : Mathématiques"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              />
              <datalist id="subjects-list">
                {subjects.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Professeur (optionnel)</label>
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                >
                  <option value="">Peu importe</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Volume (heures)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={hoursCount}
                  onChange={(e) => setHoursCount(Number(e.target.value) || 2)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Jour souhaité</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Heure souhaitée</label>
                <input
                  type="time"
                  required
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Objectif pédagogique</label>
              <textarea
                required
                rows={2}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Ex : Révision des suites numériques avant le devoir..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Envoyer la demande</span>
            </button>
          </form>

          <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
            <h2 className="text-base font-black text-navy">Mes demandes récentes</h2>
            {requests.length === 0 ? (
              <p className="text-xs text-navy/50 py-8 text-center">Aucune demande enregistrée.</p>
            ) : (
              <div className="space-y-2.5">
                {requests.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-navy/10 bg-slate-50 p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-navy">{r.subjectName} ({r.hoursCount}h)</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${REQ_BADGE[r.status] || REQ_BADGE.EN_ATTENTE}`}>
                        {r.status}
                      </span>
                    </div>
                    <div className="text-navy/70">{r.objective}</div>
                    <div className="text-navy/50 flex items-center gap-1"><Clock className="w-3 h-3" /> {r.preferredDate}</div>
                    {r.adminNote && <div className="text-teal-dark font-bold bg-teal-50 px-2.5 py-1.5 rounded-lg">Réponse admin : {r.adminNote}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "rdv" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const res = await createAppointmentAction({
                subject: rdvSubject,
                preferredDate: formatSlot(rdvDate, rdvTime),
                message: rdvMessage,
              });
              setBusy(false);
              if (res.success && res.data) {
                setAppointments((p) => [res.data, ...p]);
                setRdvSubject("");
                setRdvDate("");
                setRdvMessage("");
                notify("Demande de rendez-vous enregistrée.");
              } else {
                setErr(res.error || "Erreur lors de la demande.");
              }
            }}
            className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3.5"
          >
            <h2 className="text-base font-black text-navy">Prendre RDV avec l&apos;administration</h2>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Objet</label>
              <input
                type="text"
                required
                value={rdvSubject}
                onChange={(e) => setRdvSubject(e.target.value)}
                placeholder="Ex : Inscription / Suivi scolaire / Facture"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Jour souhaité</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={rdvDate}
                  onChange={(e) => setRdvDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Heure souhaitée</label>
                <input
                  type="time"
                  required
                  value={rdvTime}
                  onChange={(e) => setRdvTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Précisions (optionnel)</label>
              <textarea
                rows={2}
                value={rdvMessage}
                onChange={(e) => setRdvMessage(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-navy hover:bg-navy/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
              <span>Demander ce rendez-vous</span>
            </button>
          </form>

          <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
            <h2 className="text-base font-black text-navy">Historique des rendez-vous</h2>
            {appointments.length === 0 ? (
              <p className="text-xs text-navy/50 py-8 text-center">Aucun rendez-vous enregistré.</p>
            ) : (
              <div className="space-y-2.5">
                {appointments.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-navy/10 bg-slate-50 p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-navy">{a.subject}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${REQ_BADGE[a.status] || REQ_BADGE.EN_ATTENTE}`}>
                        {a.status}
                      </span>
                    </div>
                    <div className="text-navy/60">Demandé : {a.preferredDate}</div>
                    {a.confirmedSlot && <div className="font-bold text-emerald-700">Créneau confirmé : {a.confirmedSlot}</div>}
                    {a.adminNote && <div className="text-navy/70">{a.adminNote}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "eval" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!evalSubjectId) return;
              setBusy(true);
              const res = await createEvaluationAction({ subjectId: evalSubjectId, rating, comment });
              setBusy(false);
              if (res.success && res.data) {
                setEvaluations((p) => [res.data, ...p.filter((x) => x.subjectId !== evalSubjectId)]);
                setComment("");
                notify("Évaluation enregistrée. Merci pour votre retour !");
              } else {
                setErr(res.error || "Erreur envoi évaluation.");
              }
            }}
            className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
          >
            <h2 className="text-base font-black text-navy">Évaluer un cours / enseignant</h2>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Matière</label>
              <select
                required
                value={evalSubjectId}
                onChange={(e) => setEvalSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1.5">Note ({rating}/5)</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-1.5 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        n <= rating ? "fill-amber-400 text-amber-400" : "text-navy/20"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Observation / Commentaire</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ex : Explications très claires et bon rythme..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !evalSubjectId}
              className="w-full py-2.5 bg-turquoise hover:bg-teal-dark text-white rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
            >
              Envoyer mon avis
            </button>
          </form>

          <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
            <h2 className="text-base font-black text-navy">Mes évaluations envoyées</h2>
            {evaluations.length === 0 ? (
              <p className="text-xs text-navy/50 py-8 text-center">Aucune évaluation enregistrée.</p>
            ) : (
              <div className="space-y-2.5">
                {evaluations.map((ev) => (
                  <div key={ev.id} className="rounded-2xl border border-navy/10 bg-slate-50 p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-navy">{ev.subject?.name || "Matière"}</span>
                      <span className="font-black text-amber-600">{"★".repeat(ev.rating)} ({ev.rating}/5)</span>
                    </div>
                    {ev.comment && <div className="text-navy/70">{ev.comment}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
