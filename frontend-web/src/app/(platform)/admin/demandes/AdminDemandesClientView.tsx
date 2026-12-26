"use client";

import { useState } from "react";
import { BookOpen, Calendar, Star, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { updatePrivateRequestStatusAction, updateAppointmentStatusAction } from "../../demandes/actions";

const BADGE: Record<string, string> = {
  EN_ATTENTE: "bg-amber-50 text-amber-800 border-amber-200",
  ACCEPTEE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CONFIRME: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REFUSEE: "bg-red-50 text-red-700 border-red-200",
  ANNULE: "bg-red-50 text-red-700 border-red-200",
};

export default function AdminDemandesClientView({
  initialRequests,
  initialAppointments,
  initialEvaluations,
}: {
  initialRequests: any[];
  initialAppointments: any[];
  initialEvaluations: any[];
}) {
  const [tab, setTab] = useState<"cours" | "rdv" | "eval">("cours");
  const [requests, setRequests] = useState<any[]>(initialRequests);
  const [appointments, setAppointments] = useState<any[]>(initialAppointments);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  const avgRating =
    initialEvaluations.length > 0
      ? (
          initialEvaluations.reduce((s, e) => s + Number(e.rating || 0), 0) /
          initialEvaluations.length
        ).toFixed(1)
      : "—";

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
          Traitement des Demandes, RDV &amp; Avis
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Validez les cours particuliers, confirmez les rendez-vous et consultez les évaluations des élèves.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-fit">
        {[
          { id: "cours", label: `Cours particuliers (${requests.length})`, icon: BookOpen },
          { id: "rdv", label: `Rendez-vous (${appointments.length})`, icon: Calendar },
          { id: "eval", label: `Évaluations (${initialEvaluations.length} • ★ ${avgRating})`, icon: Star },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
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
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center text-xs text-navy/50 border border-navy/10">
              Aucune demande de cours particulier pour le moment.
            </div>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-navy">
                      {r.subjectName} — {r.hoursCount}h ({r.preferredDate})
                    </div>
                    <div className="text-xs text-navy/60">
                      Demandeur :{" "}
                      <strong>
                        {r.requester ? `${r.requester.firstName} ${r.requester.lastName}` : r.requesterId}
                      </strong>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black border w-fit ${BADGE[r.status] || BADGE.EN_ATTENTE}`}>
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-navy/80">{r.objective}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteMap[r.id] || ""}
                    onChange={(e) => setNoteMap((m) => ({ ...m, [r.id]: e.target.value }))}
                    placeholder="Note / réponse administrative..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
                  />
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={async () => {
                      setBusyId(r.id);
                      const res = await updatePrivateRequestStatusAction({
                        id: r.id,
                        status: "ACCEPTEE",
                        adminNote: noteMap[r.id],
                      });
                      setBusyId(null);
                      if (res.success) {
                        setRequests((p) =>
                          p.map((x) =>
                            x.id === r.id ? { ...x, status: "ACCEPTEE", adminNote: noteMap[r.id] || x.adminNote } : x
                          )
                        );
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    {busyId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Accepter
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={async () => {
                      setBusyId(r.id);
                      const res = await updatePrivateRequestStatusAction({
                        id: r.id,
                        status: "REFUSEE",
                        adminNote: noteMap[r.id],
                      });
                      setBusyId(null);
                      if (res.success) {
                        setRequests((p) =>
                          p.map((x) =>
                            x.id === r.id ? { ...x, status: "REFUSEE", adminNote: noteMap[r.id] || x.adminNote } : x
                          )
                        );
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-black cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Refuser
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "rdv" && (
        <div className="space-y-3">
          {appointments.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center text-xs text-navy/50 border border-navy/10">
              Aucun rendez-vous demandé pour le moment.
            </div>
          ) : (
            appointments.map((a) => (
              <div key={a.id} className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-navy">{a.subject}</div>
                    <div className="text-xs text-navy/60">
                      Demandé par{" "}
                      <strong>
                        {a.requester ? `${a.requester.firstName} ${a.requester.lastName}` : a.requesterId}
                      </strong>{" "}
                      • Souhait : {a.preferredDate}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black border w-fit ${BADGE[a.status] || BADGE.EN_ATTENTE}`}>
                    {a.status}
                  </span>
                </div>
                {a.message && <p className="text-xs text-navy/80">{a.message}</p>}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteMap[a.id] || ""}
                    onChange={(e) => setNoteMap((m) => ({ ...m, [a.id]: e.target.value }))}
                    placeholder="Créneau confirmé (ex : Mercredi 10h30)..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
                  />
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={async () => {
                      setBusyId(a.id);
                      const slot = noteMap[a.id] || a.preferredDate;
                      const res = await updateAppointmentStatusAction({
                        id: a.id,
                        status: "CONFIRME",
                        confirmedSlot: slot,
                      });
                      setBusyId(null);
                      if (res.success) {
                        setAppointments((p) =>
                          p.map((x) => (x.id === a.id ? { ...x, status: "CONFIRME", confirmedSlot: slot } : x))
                        );
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    Confirmer RDV
                  </button>
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={async () => {
                      setBusyId(a.id);
                      const res = await updateAppointmentStatusAction({
                        id: a.id,
                        status: "ANNULE",
                        adminNote: noteMap[a.id],
                      });
                      setBusyId(null);
                      if (res.success) {
                        setAppointments((p) =>
                          p.map((x) => (x.id === a.id ? { ...x, status: "ANNULE" } : x))
                        );
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-black cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "eval" && (
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
          {initialEvaluations.length === 0 ? (
            <p className="text-xs text-navy/50 py-8 text-center">Aucune évaluation reçue pour le moment.</p>
          ) : (
            initialEvaluations.map((ev) => (
              <div key={ev.id} className="rounded-2xl border border-navy/10 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-black text-navy">{ev.subject?.name || "Matière"}</div>
                  <div className="text-navy/60">
                    Par {ev.student ? `${ev.student.firstName} ${ev.student.lastName}` : "Élève"}
                    {ev.comment ? ` — « ${ev.comment} »` : ""}
                  </div>
                </div>
                <div className="font-black text-amber-600 shrink-0">
                  {"★".repeat(ev.rating)} ({ev.rating}/5)
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
