"use client";

import { useState } from "react";
import { Clock, Plus, Trash2, Loader2, Calendar, CheckCircle2, XCircle, AlertCircle, UserCheck } from "lucide-react";
import { createAvailabilityAction, deleteAvailabilityAction } from "./actions";
import { filterItemsByPeriod } from "@/lib/printAttendancePdf";

const STATUS_STYLE: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RETARD: "bg-amber-50 text-amber-700 border-amber-200",
  ABSENT: "bg-red-50 text-red-700 border-red-200",
  EXCUSE: "bg-sky-50 text-sky-700 border-sky-200",
};

const DAYS = [
  { value: 0, label: "Dimanche" },
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
];

export default function DisponibilitesClientView({
  initialSlots,
  initialPresences = [],
  teacherName = "Professeur",
}: {
  initialSlots: any[];
  initialPresences?: any[];
  teacherName?: string;
}) {
  const [slots, setSlots] = useState<any[]>(initialSlots);
  const [activeTab, setActiveTab] = useState<"availabilities" | "presences">("availabilities");
  const [period, setPeriod] = useState("ALL");
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [slotType, setSlotType] = useState<"RECURRING" | "DATE">("RECURRING");
  const [specificDate, setSpecificDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [mode, setMode] = useState("PRESENTIEL");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createAvailabilityAction({
      dayOfWeek,
      specificDate: slotType === "DATE" ? specificDate : undefined,
      startTime,
      endTime,
      mode,
      note,
    });
    setSaving(false);
    if (res.success && res.data) {
      setSlots((prev) => [...prev, res.data]);
      setNote("");
    } else {
      alert(res.error || "Impossible d'ajouter ce créneau.");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteAvailabilityAction(id);
    if (res.success) {
      setSlots((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const dayLabel = (d: number) => DAYS.find((x) => x.value === Number(d))?.label || `Jour ${d}`;

  const filteredPresences = filterItemsByPeriod(initialPresences, period);
  const countPresent = filteredPresences.filter((p) => p.status === "PRESENT").length;
  const countLate = filteredPresences.filter((p) => p.status === "RETARD").length;
  const countAbsent = filteredPresences.filter((p) => p.status === "ABSENT").length;

  return (
    <div className="space-y-6 w-full">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
          <Clock className="w-3.5 h-3.5 text-turquoise" />
          Espace Enseignant
        </div>
        <h1 className="text-3xl font-black text-navy tracking-tight">
          Disponibilités &amp; Présences
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Gérez vos créneaux disponibles (Dimanche → Samedi) et consultez votre historique de présences et absences.
        </p>
      </div>

      {/* Sélecteur 2 onglets distincts */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("availabilities")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "availabilities"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-turquoise/20"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Clock className={`w-4 h-4 ${activeTab === "availabilities" ? "text-turquoise" : "text-navy/40"}`} />
          <span>1. Mes Disponibilités</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              activeTab === "availabilities" ? "bg-teal-50 text-teal-dark" : "bg-navy/10 text-navy/60"
            }`}
          >
            {slots.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("presences")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "presences"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-emerald-300/60"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <UserCheck className={`w-4 h-4 ${activeTab === "presences" ? "text-emerald-600" : "text-navy/40"}`} />
          <span>2. Mes Présences &amp; Absences</span>
          {countAbsent > 0 ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-100 text-red-700">
              {countAbsent} abs.
            </span>
          ) : (
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                activeTab === "presences" ? "bg-emerald-100 text-emerald-700" : "bg-navy/10 text-navy/60"
              }`}
            >
              {filteredPresences.length}
            </span>
          )}
        </button>
      </div>

      {/* ONGLET 1 : MES DISPONIBILITÉS */}
      {activeTab === "availabilities" && (
      <div className="space-y-6">
      {/* Formulaire d'ajout */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
      >
        <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setSlotType("RECURRING")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
              slotType === "RECURRING" ? "bg-white text-navy shadow-xs" : "text-navy/60"
            }`}
          >
            Chaque semaine (Dim → Sam)
          </button>
          <button
            type="button"
            onClick={() => setSlotType("DATE")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
              slotType === "DATE" ? "bg-white text-navy shadow-xs" : "text-navy/60"
            }`}
          >
            Date précise (ex. 2 jan)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {slotType === "RECURRING" ? (
            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Jour</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Date précise</label>
              <input
                type="date"
                required
                value={specificDate}
                onChange={(e) => setSpecificDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
              />
            </div>
          )}
        <div>
          <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Début</label>
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Fin</label>
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Mode</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
          >
            <option value="PRESENTIEL">Présentiel</option>
            <option value="EN_LIGNE">En ligne</option>
            <option value="HYBRIDE">Hybride</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="py-2.5 px-4 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span>Ajouter</span>
        </button>
        </div>
      </form>

      {/* Liste des créneaux */}
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-3">
        <h2 className="text-base font-black text-navy flex items-center gap-2">
          <Calendar className="w-4 h-4 text-turquoise" />
          Créneaux enregistrés ({slots.length})
        </h2>

        {slots.length === 0 ? (
          <p className="text-xs text-navy/50 py-6 text-center">
            Aucune disponibilité saisie pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {slots.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between bg-slate-50 border border-navy/10 rounded-2xl px-4 py-3"
              >
                <div>
                  <div className="text-xs font-black text-navy flex flex-wrap items-center gap-2">
                    {s.specificDate ? (
                      <>
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-dark border border-teal-200 text-[10px] font-black uppercase">
                          Date précise
                        </span>
                        <span>
                          {new Date(s.specificDate).toLocaleDateString("fr-DZ", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-sky-900 border border-blue-200 text-[10px] font-black uppercase">
                          Récurrent
                        </span>
                        <span>{dayLabel(s.dayOfWeek)}</span>
                      </>
                    )}
                    <span>• {s.startTime} – {s.endTime}</span>
                  </div>
                  <div className="text-[11px] text-navy/50 font-semibold mt-1">
                    {s.mode || "PRESENTIEL"}{s.note ? ` • ${s.note}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className="p-2 rounded-xl text-navy/40 hover:text-red-500 hover:bg-red-50 cursor-pointer"
                  title="Supprimer ce créneau"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
      )}

      {/* ONGLET 2 : SUIVI PERSONNEL DES PRÉSENCES & ABSENCES DU PROFESSEUR */}
      {activeTab === "presences" && (
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-navy flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-orange" />
              Mes Présences &amp; Absences
            </h2>
            <p className="text-xs text-navy/60">
              Historique de vos pointages enregistrés par l&apos;administration (utilisé pour le suivi des séances et la paie).
            </p>
          </div>
          <div className="flex items-center gap-2 self-start">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer"
            >
              <option value="ALL">Toute période</option>
              <option value="7D">7 derniers jours</option>
              <option value="30D">30 derniers jours</option>
              <option value="THIS_MONTH">Ce mois</option>
              <option value="LAST_MONTH">Mois dernier</option>
              <option value="90D">3 derniers mois</option>
            </select>
          </div>
        </div>

        {/* Mini KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-50 rounded-2xl p-3 border border-navy/5">
            <div className="text-[10px] font-black uppercase text-navy/50">Total</div>
            <div className="text-lg font-black text-navy">{filteredPresences.length}</div>
          </div>
          <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200/70">
            <div className="text-[10px] font-black uppercase text-emerald-700 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Présent
            </div>
            <div className="text-lg font-black text-emerald-800">{countPresent}</div>
          </div>
          <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200/70">
            <div className="text-[10px] font-black uppercase text-amber-700 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" /> Retards
            </div>
            <div className="text-lg font-black text-amber-800">{countLate}</div>
          </div>
          <div className="bg-red-50 rounded-2xl p-3 border border-red-200/70">
            <div className="text-[10px] font-black uppercase text-red-700 flex items-center justify-center gap-1">
              <XCircle className="w-3 h-3" /> Absences
            </div>
            <div className="text-lg font-black text-red-800">{countAbsent}</div>
          </div>
        </div>

        {/* Liste des pointages */}
        {filteredPresences.length === 0 ? (
          <p className="text-xs text-navy/50 py-6 text-center">
            Aucun pointage enregistré sur cette période.
          </p>
        ) : (
          <div className="overflow-x-auto border border-navy/10 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-vlight/60 text-[10px] font-black uppercase text-navy/60 border-b border-navy/10">
                  <th className="py-2.5 px-4">Séance / Matière</th>
                  <th className="py-2.5 px-4">Classe</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5 text-xs">
                {filteredPresences.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-navy">{item.sessionTitle || "Séance"}</div>
                      <div className="text-[11px] text-navy/50">
                        {item.subjectName || "—"}{item.note ? ` • ${item.note}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-navy/70">{item.className || "—"}</td>
                    <td className="py-2.5 px-4 text-navy/70">
                      {item.sessionDate || item.recordedAt
                        ? new Date(item.sessionDate || item.recordedAt).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                          STATUS_STYLE[item.status] || "bg-slate-50 text-navy/70 border-navy/10"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
