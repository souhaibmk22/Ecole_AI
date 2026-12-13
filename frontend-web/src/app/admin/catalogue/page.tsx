"use client";

import React, { useEffect, useState } from "react";
import { Archive, Edit3, Plus, RefreshCw, Sparkles, Tag, Trash2, X } from "lucide-react";
import { apiFetch, formatDa } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

interface OfferFormState {
  code: string;
  title: string;
  titleAr: string;
  description: string;
  levelCode: string;
  trainingType: "SOUTIEN" | "INITIALE" | "CONTINUE";
  offerKind: "UNITE" | "PACKAGE" | "ABONNEMENT";
  unitFormat: string;
  durationType: string;
  priceDa: number;
  sessionsCount: number;
  hoursPerWeek: number;
  scheduleSummary: string;
  recommended: boolean;
  status: "ACTIF" | "ARCHIVE" | "BROUILLON";
  subjectIds: string[];
}

const EMPTY_FORM: OfferFormState = {
  code: "",
  title: "",
  titleAr: "",
  description: "",
  levelCode: "3AS",
  trainingType: "SOUTIEN",
  offerKind: "UNITE",
  unitFormat: "COURS_TD",
  durationType: "MENSUEL",
  priceDa: 3500,
  sessionsCount: 4,
  hoursPerWeek: 2,
  scheduleSummary: "",
  recommended: false,
  status: "ACTIF",
  subjectIds: [],
};

export default function AdminCataloguePage() {
  const [offers, setOffers] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<OfferFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [offs, lvls, subs] = await Promise.all([
        apiFetch<any[]>("/catalogue/offers?includeArchived=true"),
        apiFetch<any[]>("/catalogue/levels"),
        apiFetch<any[]>("/catalogue/subjects"),
      ]);
      setOffers(offs);
      setLevels(lvls);
      setSubjects(subs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setError(null);
    setForm({ ...EMPTY_FORM, levelCode: levels[0]?.code || "3AS" });
    setModalOpen(true);
  };

  const openEdit = (offer: any) => {
    setEditingId(offer.id);
    setError(null);
    setForm({
      code: offer.code,
      title: offer.title,
      titleAr: offer.titleAr || "",
      description: offer.description,
      levelCode: offer.levelCode,
      trainingType: offer.trainingType,
      offerKind: offer.offerKind,
      unitFormat: offer.unitFormat,
      durationType: offer.durationType,
      priceDa: offer.priceDa,
      sessionsCount: offer.sessionsCount,
      hoursPerWeek: offer.hoursPerWeek,
      scheduleSummary: offer.scheduleSummary || "",
      recommended: Boolean(offer.recommended),
      status: offer.status,
      subjectIds: (offer.offerSubjects || []).map((os: any) => os.subjectId),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await apiFetch(`/catalogue/offers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/catalogue/offers", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'enregistrement de l'offre.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/catalogue/offers/${id}`, { method: "DELETE" });
    await loadData();
  };

  const toggleSubject = (subjectId: string) => {
    setForm((prev) => ({
      ...prev,
      subjectIds: prev.subjectIds.includes(subjectId)
        ? prev.subjectIds.filter((s) => s !== subjectId)
        : [...prev.subjectIds, subjectId],
    }));
  };

  return (
    <PlatformShell expectedRoles={["ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                <Tag className="h-6 w-6 text-orange" />
                Gestion du Catalogue &amp; Tarifs (Dinars Algériens)
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Créez, modifiez ou archivez les unités de soutien, packs BAC/BEM et ateliers en Dinars (DA).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={loadData}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold hover:bg-gray-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" /> Actualiser
              </button>
              <button
                data-testid="new-offer-btn"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-orange px-5 py-2.5 text-xs font-black text-white shadow-md hover:bg-orange-dark cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Nouvelle Offre
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">Chargement des offres...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  data-testid={`admin-offer-${offer.code}`}
                  className={`rounded-3xl border bg-white p-5 shadow-sm flex flex-col justify-between ${
                    offer.status === "ARCHIVE" ? "opacity-65 border-gray-200" : "border-gray-100"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[11px] font-black text-orange">{offer.code}</span>
                      <div className="flex items-center gap-1.5">
                        {offer.recommended && (
                          <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Top
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                            offer.status === "ACTIF"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {offer.status}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-base font-black text-navy">{offer.title}</h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{offer.description}</p>
                    <div className="mt-3 text-xs font-bold text-gray-600">
                      {offer.levelCode} • {offer.offerKind} • {offer.unitFormat}
                    </div>
                    <div className="mt-1 text-lg font-black text-turquoise">{formatDa(offer.priceDa)}</div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    <button
                      data-testid={`edit-offer-${offer.code}`}
                      onClick={() => openEdit(offer)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-vlight px-3 py-1.5 text-xs font-black text-navy hover:bg-blue-100 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Modifier
                    </button>
                    <button
                      data-testid={`delete-offer-${offer.code}`}
                      onClick={() => handleDelete(offer.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      {offer.status === "ARCHIVE" ? <Trash2 className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {modalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-navy/10 my-8">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                  <h3 className="text-lg font-black text-navy">
                    {editingId ? "Modifier l'offre pédagogique" : "Créer une nouvelle offre (DA)"}
                  </h3>
                  <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-full hover:bg-gray-100">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {error && (
                  <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-bold text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSave} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-navy mb-1">Code offre</label>
                      <input
                        data-testid="offer-code-input"
                        type="text"
                        disabled={Boolean(editingId)}
                        value={form.code}
                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                        placeholder="Ex: OFF-INFO-3AS"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-navy mb-1">Titre *</label>
                      <input
                        data-testid="offer-title-input"
                        type="text"
                        required
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="Ex: Stage Intensif Maths BAC 2027"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-navy mb-1">Titre arabe (optionnel)</label>
                      <input
                        type="text"
                        value={form.titleAr}
                        onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Résumé créneau / EDT</label>
                      <input
                        type="text"
                        value={form.scheduleSummary}
                        onChange={(e) => setForm({ ...form, scheduleSummary: e.target.value })}
                        placeholder="Ex: Sam. 09h-11h & Mar. 17h30-18h30"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-navy mb-1">Description *</label>
                    <textarea
                      data-testid="offer-desc-input"
                      rows={2}
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-navy mb-1">Niveau</label>
                      <select
                        value={form.levelCode}
                        onChange={(e) => setForm({ ...form, levelCode: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        {levels.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.code} — {l.labelFr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Type</label>
                      <select
                        value={form.trainingType}
                        onChange={(e) => setForm({ ...form, trainingType: e.target.value as any })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        <option value="SOUTIEN">Soutien scolaire</option>
                        <option value="INITIALE">Formation initiale</option>
                        <option value="CONTINUE">Formation continue</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Catégorie</label>
                      <select
                        value={form.offerKind}
                        onChange={(e) => setForm({ ...form, offerKind: e.target.value as any })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        <option value="UNITE">À l&apos;unité</option>
                        <option value="PACKAGE">Package complet</option>
                        <option value="ABONNEMENT">Abonnement</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Format</label>
                      <select
                        value={form.unitFormat}
                        onChange={(e) => setForm({ ...form, unitFormat: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        <option value="COURS_TD">Cours + TD</option>
                        <option value="COURS">Cours</option>
                        <option value="TD">TD</option>
                        <option value="TP">TP / Labo</option>
                        <option value="ATELIER">Atelier</option>
                        <option value="STAGE_INTENSIF">Stage intensif</option>
                        <option value="EXAMEN_BLANC">Examens blancs</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-navy mb-1">Prix (DA) *</label>
                      <input
                        data-testid="offer-price-input"
                        type="number"
                        min={500}
                        required
                        value={form.priceDa}
                        onChange={(e) => setForm({ ...form, priceDa: Number(e.target.value) })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Périodicité</label>
                      <select
                        value={form.durationType}
                        onChange={(e) => setForm({ ...form, durationType: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        <option value="MENSUEL">Mensuel</option>
                        <option value="TRIMESTRE">Trimestre</option>
                        <option value="SEMESTRE">Semestre</option>
                        <option value="ANNEE">Année</option>
                        <option value="STAGE_COURT">Stage court</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Nb Séances</label>
                      <input
                        type="number"
                        min={1}
                        value={form.sessionsCount}
                        onChange={(e) => setForm({ ...form, sessionsCount: Number(e.target.value) })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-navy mb-1">Statut</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                        className="w-full rounded-xl border border-gray-200 px-2.5 py-2"
                      >
                        <option value="ACTIF">ACTIF</option>
                        <option value="BROUILLON">BROUILLON</option>
                        <option value="ARCHIVE">ARCHIVÉ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-navy mb-1.5">Matières associées</label>
                    <div className="flex flex-wrap gap-2">
                      {subjects.map((s) => {
                        const checked = form.subjectIds.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => toggleSubject(s.id)}
                            className={`px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                              checked
                                ? "bg-navy text-white border-navy"
                                : "bg-gray-50 text-gray-600 border-gray-200"
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-2 font-bold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.recommended}
                      onChange={(e) => setForm({ ...form, recommended: e.target.checked })}
                    />
                    <span>Mettre en avant comme offre recommandée / populaire</span>
                  </label>

                  <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-gray-200 font-bold text-navy cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      data-testid="submit-offer-btn"
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-xl bg-orange hover:bg-orange-dark text-white font-black cursor-pointer disabled:opacity-50"
                    >
                      {saving ? "Enregistrement..." : editingId ? "Mettre à jour" : "Créer l'offre"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
