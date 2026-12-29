"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, GraduationCap, Search, Loader2, ChevronLeft, ChevronRight, CheckCircle2, Clock, XCircle, AlertCircle, Printer } from "lucide-react";
import { fetchPaginatedAttendanceAction, markTeacherPresenceAction } from "./actions";
import { filterItemsByPeriod, printAttendancePdf } from "@/lib/printAttendancePdf";

interface ServerAttendanceHistoryPanelProps {
  allClasses: Array<{ id: string; name: string; levelCode?: string | null }>;
  allSubjects: Array<{ id: string; name: string; classGroupId?: string; className?: string; levelCode?: string | null }>;
  allTeachers?: Array<{ id: string; firstName: string; lastName: string }>;
  allStudents?: Array<{ id: string; firstName: string; lastName: string; classGroupIds?: string[] }>;
  sessions: Array<{ id: string; title: string; startTime: string; classGroupId?: string | null; subjectId?: string | null; teacher?: any; teacherPresence?: string; subject?: { id?: string; name?: string; classGroupId?: string; className?: string } | null }>;
}

const STATUS_STYLE: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RETARD: "bg-amber-50 text-amber-700 border-amber-200",
  ABSENT: "bg-red-50 text-red-700 border-red-200",
  EXCUSE: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function ServerAttendanceHistoryPanel({
  allClasses,
  allSubjects,
  allTeachers = [],
  allStudents = [],
  sessions,
}: ServerAttendanceHistoryPanelProps) {
  const [target, setTarget] = useState<"STUDENTS" | "TEACHERS">("STUDENTS");
  const [classGroupId, setClassGroupId] = useState("ALL");
  const [subjectId, setSubjectId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [period, setPeriod] = useState("30D");
  const [search, setSearch] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    classGroupId: "ALL",
    subjectId: "ALL",
    status: "ALL",
    search: "",
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ items: any[]; total: number; totalPages: number; stats: any }>({
    items: [],
    total: 0,
    totalPages: 1,
    stats: null,
  });

  // Pointage rapide présence enseignant
  const [tpSessionId, setTpSessionId] = useState(sessions[0]?.id || "");
  const [tpStatus, setTpStatus] = useState<"PRESENT" | "RETARD" | "ABSENT" | "EXCUSE">("PRESENT");
  const [tpNote, setTpNote] = useState("");
  const [tpSaving, setTpSaving] = useState(false);
  const [tpToast, setTpToast] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const res = await fetchPaginatedAttendanceAction({
      target,
      classGroupId: appliedFilters.classGroupId,
      subjectId: appliedFilters.subjectId,
      status: appliedFilters.status,
      search: appliedFilters.search,
      page,
      limit: 10,
    });
    if (res.success) {
      setData({
        items: res.items,
        total: res.total,
        totalPages: res.totalPages,
        stats: res.stats,
      });
    }
    setLoading(false);
  }, [target, appliedFilters, page]);

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters({ classGroupId, subjectId, status, search });
  };

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSaveTeacherPresence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tpSessionId) return;
    setTpSaving(true);
    setTpToast(null);
    const res = await markTeacherPresenceAction({
      sessionId: tpSessionId,
      status: tpStatus,
      note: tpNote,
    });
    setTpSaving(false);
    if (res.success) {
      setTpToast(`Présence enseignant enregistrée : ${tpStatus}`);
      setTpNote("");
      if (target === "TEACHERS") loadHistory();
      setTimeout(() => setTpToast(null), 4000);
    } else {
      alert(res.error || "Erreur pointage professeur.");
    }
  };

  const handlePrintPdf = () => {
    const filtered = filterItemsByPeriod(data.items, period);
    printAttendancePdf({
      title:
        target === "TEACHERS"
          ? "Fiche de Présence Enseignants (Justificatif de Paie)"
          : "Fiche de Présence Élèves",
      subtitle: `Période : ${period} • Filtre : ${appliedFilters.search || "Tous"} • Statut : ${appliedFilters.status}`,
      personLabel: target === "TEACHERS" ? "Professeur" : "Élève",
      items: filtered,
      stats: period === "ALL" ? data.stats : null,
    });
  };

  const selectedClassObj = allClasses.find((c) => c.id === classGroupId);

  const filteredStudents =
    classGroupId === "ALL"
      ? allStudents
      : allStudents.filter((s) => (s.classGroupIds || []).includes(classGroupId));

  const sessionSubjectIdsForClass = new Set(
    sessions
      .filter((s) => {
        if (classGroupId === "ALL") return true;
        return (
          s.classGroupId === classGroupId ||
          s.subject?.classGroupId === classGroupId ||
          (selectedClassObj &&
            s.subject?.className &&
            s.subject.className.trim().toLowerCase() ===
              selectedClassObj.name.trim().toLowerCase())
        );
      })
      .map((s) => s.subjectId || s.subject?.id)
      .filter(Boolean) as string[]
  );

  const filteredSubjects =
    classGroupId === "ALL"
      ? allSubjects
      : allSubjects.filter(
          (sub) =>
            sessionSubjectIdsForClass.has(sub.id) ||
            (selectedClassObj?.levelCode &&
              sub.levelCode &&
              sub.levelCode === selectedClassObj.levelCode) ||
            sub.classGroupId === classGroupId
        );

  return (
    <div className="space-y-6">
      {/* Pointage Présence Enseignant */}
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-navy flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-turquoise" />
              Pointage Présence Enseignant
            </h2>
            <p className="text-xs text-navy/60">
              Enregistrez le statut (Présent, Retard, Absent, Excusé) d&apos;un professeur sur une séance.
            </p>
          </div>
          {tpToast && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {tpToast}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveTeacherPresence} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Séance</label>
            <select
              value={tpSessionId}
              onChange={(e) => setTpSessionId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} — {s.teacher ? `${s.teacher.firstName || ""} ${s.teacher.lastName || ""}`.trim() : "Prof"}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Statut</label>
            <select
              value={tpStatus}
              onChange={(e) => setTpStatus(e.target.value as any)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
            >
              <option value="PRESENT">PRÉSENT</option>
              <option value="RETARD">RETARD</option>
              <option value="ABSENT">ABSENT</option>
              <option value="EXCUSE">EXCUSÉ</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Note / Motif</label>
            <input
              type="text"
              value={tpNote}
              onChange={(e) => setTpNote(e.target.value)}
              placeholder="Ex : Retard 15 min..."
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={tpSaving || !tpSessionId}
              className="w-full py-2.5 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {tpSaving ? "Envoi..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>

      {/* Historique Paginé Serveur (PostgreSQL + Cache Redis) */}
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-navy">Historique Paginé Serveur (Élèves &amp; Professeurs)</h2>
            <p className="text-xs text-navy/60">
              Pagination haute volumétrie directement depuis PostgreSQL (ms-scolarite + cache Redis).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-navy/15 text-navy text-xs font-black flex items-center gap-1.5 cursor-pointer"
              title="Imprimer la fiche de présence en PDF (justificatif assiduité / paie prof)"
            >
              <Printer className="w-3.5 h-3.5 text-orange" />
              Imprimer PDF
            </button>
            <div className="flex items-center gap-1 bg-blue-vlight p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTarget("STUDENTS");
                setSearch("");
                setAppliedFilters((prev) => ({ ...prev, search: "" }));
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                target === "STUDENTS" ? "bg-navy text-white shadow-xs" : "text-navy/60 hover:text-navy"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Élèves
            </button>
            <button
              type="button"
              onClick={() => {
                setTarget("TEACHERS");
                setSearch("");
                setAppliedFilters((prev) => ({ ...prev, search: "" }));
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                target === "TEACHERS" ? "bg-turquoise text-white shadow-xs" : "text-navy/60 hover:text-navy"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Professeurs
            </button>
            </div>
          </div>
        </div>

        {/* Filtres serveur en cascade (gauche → droite : Classe → Élève/Prof → Matière → Statut → Période → Appliquer) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          <select
            value={classGroupId}
            onChange={(e) => {
              setClassGroupId(e.target.value);
              if (target === "STUDENTS") setSearch("");
              setSubjectId("ALL");
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
          >
            <option value="ALL">Toutes les classes</option>
            {allClasses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
          >
            <option value="">
              {target === "TEACHERS"
                ? "Tous les professeurs"
                : classGroupId === "ALL"
                ? "Tous les élèves"
                : `Élèves de la classe (${filteredStudents.length})`}
            </option>
            {(target === "TEACHERS" ? allTeachers : filteredStudents).map((p) => {
              const name = `${p.firstName || ""} ${p.lastName || ""}`.trim();
              if (!name) return null;
              return (
                <option key={p.id} value={name}>
                  {name}
                </option>
              );
            })}
          </select>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setPage(1);
            }}
            disabled={classGroupId !== "ALL" && filteredSubjects.length === 0}
            className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy disabled:opacity-50"
          >
            <option value="ALL">
              {classGroupId === "ALL"
                ? "Toutes les matières"
                : filteredSubjects.length === 0
                ? "Aucune matière"
                : `Matières (${filteredSubjects.length})`}
            </option>
            {filteredSubjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PRESENT">PRÉSENT</option>
            <option value="RETARD">RETARD</option>
            <option value="ABSENT">ABSENT</option>
            <option value="EXCUSE">EXCUSÉ</option>
          </select>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
          >
            <option value="ALL">Toute période</option>
            <option value="7D">7 derniers jours</option>
            <option value="30D">30 derniers jours</option>
            <option value="THIS_MONTH">Ce mois</option>
            <option value="LAST_MONTH">Mois dernier</option>
            <option value="90D">3 derniers mois</option>
          </select>
          <button
            type="button"
            onClick={handleApplyFilters}
            className="px-4 py-2 rounded-xl bg-navy hover:bg-navy/90 text-white text-xs font-black cursor-pointer whitespace-nowrap"
          >
            Appliquer
          </button>
        </div>

        {/* Stats SQL */}
        {data.stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-slate-50 rounded-2xl p-3 border border-navy/5">
              <div className="text-[10px] font-black uppercase text-navy/50">Total</div>
              <div className="text-lg font-black text-navy">{data.stats.total ?? data.total}</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200/70">
              <div className="text-[10px] font-black uppercase text-emerald-700 flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Présents
              </div>
              <div className="text-lg font-black text-emerald-800">{data.stats.present ?? 0}</div>
            </div>
            <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200/70">
              <div className="text-[10px] font-black uppercase text-amber-700 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Retards
              </div>
              <div className="text-lg font-black text-amber-800">{data.stats.retard ?? 0}</div>
            </div>
            <div className="bg-red-50 rounded-2xl p-3 border border-red-200/70">
              <div className="text-[10px] font-black uppercase text-red-700 flex items-center justify-center gap-1">
                <XCircle className="w-3 h-3" /> Absents
              </div>
              <div className="text-lg font-black text-red-800">{data.stats.absent ?? 0}</div>
            </div>
          </div>
        )}

        {/* Table paginée */}
        <div className="overflow-x-auto border border-navy/10 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60">
              <tr>
                <th className="px-4 py-3">{target === "STUDENTS" ? "Élève" : "Professeur"}</th>
                <th className="px-4 py-3">Séance / Matière</th>
                <th className="px-4 py-3">Classe</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-navy/50">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-turquoise" />
                    Chargement...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-navy/50">
                    <AlertCircle className="w-5 h-5 mx-auto mb-1 text-navy/30" />
                    Aucun enregistrement trouvé pour ces filtres.
                  </td>
                </tr>
              ) : (
                data.items.map((it: any, idx: number) => {
                  const st = it.status || "PRESENT";
                  return (
                    <tr key={it.id || idx} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-navy">
                        {it.personName || it.studentName || it.teacherName || "Utilisateur"}
                      </td>
                      <td className="px-4 py-3 text-navy/80">
                        <div className="font-semibold">{it.sessionTitle || it.title || "Séance"}</div>
                        <div className="text-[11px] text-navy/50">{it.subjectName || ""}</div>
                      </td>
                      <td className="px-4 py-3 text-navy/70">{it.className || "—"}</td>
                      <td className="px-4 py-3 text-navy/60 whitespace-nowrap">
                        {it.dateIso
                          ? new Date(it.dateIso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${STATUS_STYLE[st] || STATUS_STYLE.PRESENT}`}>
                          {st}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-xs text-navy/60">
          <span>
            Page {page} / {data.totalPages} ({data.total} résultat{data.total > 1 ? "s" : ""})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Précédent
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages || loading}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              Suivant <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
