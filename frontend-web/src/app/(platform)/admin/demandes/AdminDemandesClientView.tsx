"use client";

import { useState, useEffect } from "react";
import { gatewayFetch, formatDa } from "@/lib/api";
import { updatePrivateRequestStatusAction, updateAppointmentStatusAction } from "../../demandes/actions";

const BADGE: Record<string, string> = {
  EN_ATTENTE: "bg-amber-50 text-amber-800 border-amber-200",
  ACCEPTEE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CONFIRME: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REFUSEE: "bg-red-50 text-red-700 border-red-200",
  ANNULE: "bg-red-50 text-red-700 border-red-200",
};

import { BookOpen, Calendar, Star, CheckCircle2, XCircle, Loader2, Mail, Phone, MessageCircle } from "lucide-react";
export default function AdminDemandesClientView({
  initialRequests,
  initialAppointments,
  initialEvaluations,
  initialPublicInquiries = [],
  hideEvaluations = false,
  token,
}: {
  initialRequests: any[];
  initialAppointments: any[];
  initialEvaluations: any[];
  initialPublicInquiries?: any[];
  hideEvaluations?: boolean;
  token?: string | null;
}) {
  const [tab, setTab] = useState<"cours" | "rdv" | "eval" | "vitrine">("cours");
  const [inquiries, setInquiries] = useState<any[]>(initialPublicInquiries);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "vitrine" || t === "cours" || t === "rdv" || (t === "eval" && !hideEvaluations)) {
      setTab(t);
    }
  }, [hideEvaluations]);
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

      <div className="flex flex-col sm:flex-row gap-2 bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs w-full">
        {[
          { id: "cours", label: `Cours particuliers (${requests.length})`, icon: BookOpen },
          { id: "rdv", label: `Rendez-vous (${appointments.length})`, icon: Calendar },
          ...(!hideEvaluations
            ? [{ id: "eval", label: `Évaluations (${initialEvaluations.length} • ★ ${avgRating})`, icon: Star }]
            : []),
          { id: "vitrine", label: `Vitrine & Candidatures (${initialPublicInquiries.length})`, icon: Mail },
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

      {tab === "eval" && !hideEvaluations && (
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

      {tab === "vitrine" && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center text-xs text-navy/50 border border-navy/10">
              Aucun message de contact ni candidature enseignant ni pré-inscription reçus depuis la vitrine.
            </div>
          ) : (
            inquiries.map((inq) => {
              const isTeacher = inq.type === "PUBLIC_TEACHER_APPLICATION";
              const isPreEnroll = inq.type === "PUBLIC_PRE_ENROLLMENT";
              const waRaw = String(inq.whatsapp || inq.phone || inq.parentPhone || "").replace(/\D/g, "");
              const waNum = waRaw.startsWith("0") ? `213${waRaw.slice(1)}` : waRaw;
              const displayPhone = inq.phone || inq.parentPhone;
              const displayEmail = inq.email || inq.parentEmail;
              const displayName = isPreEnroll
                ? `${inq.studentFirstName || ""} ${inq.studentLastName || ""}`.trim()
                : inq.fullName || "Visiteur";
              return (
                <div
                  key={inq.id}
                  className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-2.5 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                          isPreEnroll
                            ? "bg-orange/10 text-orange border-orange/30"
                            : isTeacher
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : "bg-teal-50 text-teal-dark border-teal-200"
                        }`}
                      >
                        {isPreEnroll
                          ? `Pré-inscription ${inq.reference || ""}`
                          : isTeacher
                          ? "Candidature Enseignant"
                          : "Contact Vitrine"}
                      </span>
                      <span className="text-sm font-black text-navy">{displayName}</span>
                      {isPreEnroll && inq.status && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                            inq.status === "VALIDEE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : inq.status === "REFUSEE"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {inq.status}
                        </span>
                      )}
                      {inq.specialty && (
                        <span className="font-bold text-navy/60">• {inq.specialty}</span>
                      )}
                      {inq.subject && !isTeacher && !isPreEnroll && (
                        <span className="font-bold text-navy/60">• {inq.subject}</span>
                      )}
                    </div>
                    <span className="text-[11px] text-navy/50">
                      {inq.createdAt ? new Date(inq.createdAt).toLocaleString("fr-FR") : ""}
                    </span>
                  </div>
                  {isPreEnroll && (
                    <div className="bg-slate-50 border border-navy/10 rounded-2xl p-3.5 text-navy/80 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                            inq.enrollmentType === "STUDENT_ONLY"
                              ? "bg-sky-50 text-sky-800 border-sky-200"
                              : "bg-indigo-50 text-indigo-800 border-indigo-200"
                          }`}
                        >
                          {inq.enrollmentType === "STUDENT_ONLY"
                            ? "🎓 Élève seul — 1 compte à créer"
                            : "👨‍👧 Parent + Élève — 2 comptes à créer"}
                        </span>
                        <span className="text-[11px] font-bold text-navy/60">
                          Mode : {inq.paymentMode || "GUICHET_ESPECES"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="bg-white rounded-xl p-2.5 border border-navy/5">
                          <div className="text-[10px] font-black uppercase text-navy/50">Élève</div>
                          <div className="font-bold text-navy">
                            {inq.studentFirstName} {inq.studentLastName}
                          </div>
                          <div className="text-navy/60">
                            Niveau : {inq.studentLevel || "—"} • {inq.campus || "—"}
                          </div>
                        </div>
                        {inq.enrollmentType !== "STUDENT_ONLY" && (
                          <div className="bg-white rounded-xl p-2.5 border border-navy/5">
                            <div className="text-[10px] font-black uppercase text-navy/50">Parent / Tuteur</div>
                            <div className="font-bold text-navy">
                              {inq.parentFirstName || "Parent"} {inq.parentLastName || inq.studentLastName || ""}
                            </div>
                            <div className="text-navy/60">
                              {inq.parentEmail || "—"} {inq.parentPhone ? `• ${inq.parentPhone}` : ""}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div>
                          <strong>Offre(s) :</strong>{" "}
                          {Array.isArray(inq.offerTitles) && inq.offerTitles.length > 0
                            ? inq.offerTitles.join(" + ")
                            : "—"}
                        </div>
                        <div className="font-black text-navy text-xs">
                          Total : {formatDa(inq.totalAmountDa || 0)}
                        </div>
                      </div>

                      {(inq.createdParentPseudo || inq.createdStudentEmail) && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-[11px] text-emerald-800 space-y-0.5 font-bold">
                          {inq.createdParentPseudo && (
                            <div>✓ Compte Parent créé : @{inq.createdParentPseudo} ({inq.parentEmail})</div>
                          )}
                          {inq.createdStudentEmail && (
                            <div>
                              ✓ Compte Élève créé : @{inq.createdStudentPseudo} ({inq.createdStudentEmail})
                            </div>
                          )}
                          {inq.assignedClassGroupName && (
                            <div className="text-teal-dark font-bold mt-1">
                              ✓ Affecté automatiquement au groupe : {inq.assignedClassGroupName}
                              {inq.createdEnrollmentRef ? ` • Dossier ${inq.createdEnrollmentRef}` : ""}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {inq.experience && (
                    <div className="text-navy/70"><strong>Expérience :</strong> {inq.experience}</div>
                  )}
                  {inq.message && <p className="text-navy/80">{inq.message}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {displayPhone && (
                        <a
                          href={`tel:${displayPhone}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy font-bold"
                        >
                          <Phone className="w-3.5 h-3.5 text-navy/60" /> {displayPhone}
                        </a>
                      )}
                      {waNum && (
                        <a
                          href={`https://wa.me/${waNum}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )}
                      {displayEmail && (
                        <a
                          href={`mailto:${displayEmail}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-vlight text-navy font-bold"
                        >
                          <Mail className="w-3.5 h-3.5 text-turquoise" /> {displayEmail}
                        </a>
                      )}
                    </div>

                    {isPreEnroll && inq.status === "EN_ATTENTE_VALIDATION" && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={async () => {
                            setBusyId(inq.id);
                            try {
                              const res = await gatewayFetch<any>(
                                `/scolarite/pre-enrollments/${inq.id}/approve`,
                                { method: "POST", token, body: JSON.stringify({}) }
                              );
                              alert(res?.message || "Comptes créés et identifiants envoyés !");
                              setInquiries((prev) =>
                                prev.map((x) =>
                                  x.id === inq.id
                                    ? {
                                        ...x,
                                        status: "VALIDEE",
                                        createdStudentPseudo: res?.student?.pseudo,
                                        createdStudentEmail: res?.student?.email,
                                      }
                                    : x
                                )
                              );
                            } catch (err: any) {
                              alert(err?.message || "Erreur lors de la validation.");
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer disabled:opacity-50"
                        >
                          {busyId === inq.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Valider &amp; Envoyer accès
                        </button>
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={async () => {
                            setBusyId(inq.id);
                            try {
                              await gatewayFetch(`/scolarite/pre-enrollments/${inq.id}/reject`, {
                                method: "POST",
                                token,
                                body: JSON.stringify({}),
                              });
                              setInquiries((prev) =>
                                prev.map((x) => (x.id === inq.id ? { ...x, status: "REFUSEE" } : x))
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Refuser
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
