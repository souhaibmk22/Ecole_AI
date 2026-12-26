"use client";

import { useState } from "react";
import { Clock, Plus, Trash2, Loader2, Calendar } from "lucide-react";
import { createAvailabilityAction, deleteAvailabilityAction } from "./actions";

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
}: {
  initialSlots: any[];
}) {
  const [slots, setSlots] = useState<any[]>(initialSlots);
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [mode, setMode] = useState("PRESENTIEL");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createAvailabilityAction({ dayOfWeek, startTime, endTime, mode, note });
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

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
          <Clock className="w-3.5 h-3.5 text-turquoise" />
          Espace Enseignant
        </div>
        <h1 className="text-3xl font-black text-navy tracking-tight">
          Mes Disponibilités Hebdomadaires
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Indiquez vos créneaux disponibles (Dimanche → Samedi) pour aider l&apos;administration à planifier vos séances.
        </p>
      </div>

      {/* Formulaire d'ajout */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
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
                  <div className="text-xs font-black text-navy">
                    {dayLabel(s.dayOfWeek)} • {s.startTime} – {s.endTime}
                  </div>
                  <div className="text-[11px] text-navy/50 font-semibold">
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
  );
}
