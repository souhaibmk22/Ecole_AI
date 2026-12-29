"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Plus, Trash2, Edit3, Loader2, Check, X, Users, Video } from "lucide-react";
import { gatewayFetch } from "@/lib/api";

export default function AdminRoomsPanel({ token }: { token?: string | null }) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [campus, setCampus] = useState("Campus Sidi Bel Abbès");
  const [capacity, setCapacity] = useState("30");
  const [isVirtual, setIsVirtual] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await gatewayFetch<any[]>("/scolarite/rooms", { token, timeoutMs: 4000 });
      setRooms(Array.isArray(data) ? data : []);
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCampus("Campus Sidi Bel Abbès");
    setCapacity("30");
    setIsVirtual(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await gatewayFetch(`/scolarite/rooms/${editingId}`, {
          method: "PATCH",
          token,
          body: JSON.stringify({ name, campus, capacity: Number(capacity) || 30, isVirtual }),
        });
        showToast("Salle mise à jour !");
      } else {
        await gatewayFetch("/scolarite/rooms", {
          method: "POST",
          token,
          body: JSON.stringify({ name, campus, capacity: Number(capacity) || 30, isVirtual }),
        });
        showToast("Nouvelle salle créée !");
      }
      resetForm();
      await loadRooms();
    } catch (err: any) {
      alert(err?.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (r: any) => {
    setEditingId(r.id);
    setName(r.name || "");
    setCampus(r.campus || "Campus Sidi Bel Abbès");
    setCapacity(String(r.capacity || 30));
    setIsVirtual(Boolean(r.isVirtual));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette salle ?")) return;
    try {
      await gatewayFetch(`/scolarite/rooms/${id}`, { method: "DELETE", token });
      showToast("Salle supprimée.");
      await loadRooms();
    } catch (err: any) {
      alert(err?.message || "Suppression impossible.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-navy flex items-center gap-2">
              <Building2 className="w-5 h-5 text-turquoise" />
              Gestion des Salles &amp; Taux d&apos;Occupation
            </h2>
            <p className="text-xs text-navy/60">
              Créez et administrez vos salles de cours (présentiel ou virtuelles) avec suivi de charge hebdomadaire.
            </p>
          </div>
          {toast && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> {toast}
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Nom de la salle</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Salle 104 / Labo Physique"
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Campus</label>
            <input
              type="text"
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-navy/60 mb-1">Capacité</label>
            <input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
            />
          </div>
          <label className="flex items-center gap-2 px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={isVirtual}
              onChange={(e) => setIsVirtual(e.target.checked)}
              className="accent-turquoise"
            />
            Virtuelle
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 px-3 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              {editingId ? "Modifier" : "Ajouter"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy cursor-pointer"
                title="Annuler"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-navy/50">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-turquoise" />
          Chargement des salles...
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-dashed border-navy/15 text-center text-xs text-navy/50">
          Aucune salle configurée pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-navy">{r.name}</span>
                    {r.isVirtual && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-black">
                        <Video className="w-2.5 h-2.5" /> Virtuelle
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-navy/50">{r.campus}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(r)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-navy/50 hover:text-navy cursor-pointer"
                    title="Modifier"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-navy/50 hover:text-red-600 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-navy/70">
                  <Users className="w-3.5 h-3.5 text-turquoise" /> {r.capacity} places
                </span>
                <span className="text-[11px] font-bold text-navy/60">
                  {r.weekHours ?? 0}h / sem • {r.totalSessions ?? 0} séance(s)
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-black uppercase text-navy/60">
                  <span>Taux d&apos;occupation hebdo</span>
                  <span className="text-teal-dark">{r.occupancyRate ?? 0}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      (r.occupancyRate ?? 0) >= 75
                        ? "bg-orange"
                        : (r.occupancyRate ?? 0) >= 35
                        ? "bg-turquoise"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, r.occupancyRate ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
