"use client";

import React, { useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";
import StatCard from "@/components/platform/StatCard";

interface AdminCatalogueClientViewProps {
  initialOffers: any[];
  levels: any[];
  subjects: any[];
  token?: string | null;
}

const TRAINING_TYPES = [
  { value: "SOUTIEN", label: "Soutien scolaire" },
  { value: "INITIALE", label: "Formation initiale" },
  { value: "CONTINUE", label: "Formation continue" },
];

const OFFER_KINDS = [
  { value: "UNITE", label: "À l'unité" },
  { value: "PACKAGE", label: "Package / Pack" },
  { value: "ABONNEMENT", label: "Abonnement" },
];

const UNIT_FORMATS = [
  { value: "COURS_TD", label: "Cours + TD" },
  { value: "COURS", label: "Cours magistral" },
  { value: "TD", label: "TD / Exercices" },
  { value: "TP", label: "TP / Atelier" },
  { value: "STAGE_INTENSIF", label: "Stage intensif" },
  { value: "EXAMEN_BLANC", label: "Examen blanc" },
];

const DURATION_TYPES = [
  { value: "MENSUEL", label: "Mensuel" },
  { value: "TRIMESTRIEL", label: "Trimestriel" },
  { value: "SEMESTRIEL", label: "Semestriel" },
  { value: "ANNUEL", label: "Annuel" },
  { value: "HEBDOMADAIRE", label: "Hebdomadaire" },
  { value: "SEANCE", label: "À la séance" },
];

export default function AdminCatalogueClientView({
  initialOffers,
  levels,
  subjects,
  token,
}: AdminCatalogueClientViewProps) {
  const [offers, setOffers] = useState<any[]>(initialOffers);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [trainingType, setTrainingType] = useState("SOUTIEN");
  const [offerKind, setOfferKind] = useState("UNITE");
  const [unitFormat, setUnitFormat] = useState("COURS_TD");
  const [durationType, setDurationType] = useState("MENSUEL");
  const [levelCode, setLevelCode] = useState(levels[0]?.code || "3AS");
  const [priceDa, setPriceDa] = useState(3500);
  const [sessionsCount, setSessionsCount] = useState(4);
  const [hoursPerWeek, setHoursPerWeek] = useState(2);
  const [scheduleSummary, setScheduleSummary] = useState("");
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [status, setStatus] = useState("ACTIF");
  const [recommended, setRecommended] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshOffers = async () => {
    setLoading(true);
    try {
      const list = await gatewayFetch<any[]>("/catalogue/offers?includeArchived=true", { token });
      setOffers(Array.isArray(list) ? list : []);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setCode(`OFF-${Date.now().toString().slice(-4)}`);
    setTitle("");
    setDescription("");
    setTrainingType("SOUTIEN");
    setOfferKind("UNITE");
    setUnitFormat("COURS_TD");
    setDurationType("MENSUEL");
    setLevelCode(levels[0]?.code || "3AS");
    setPriceDa(3500);
    setSessionsCount(4);
    setHoursPerWeek(2);
    setScheduleSummary("Dimanche & Mercredi • 17h00 – 19h00");
    setSubjectIds([]);
    setStatus("ACTIF");
    setRecommended(false);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (offer: any) => {
    setEditing(offer);
    setCode(offer.code || "");
    setTitle(offer.title || "");
    setDescription(offer.description || "");
    setTrainingType(offer.trainingType || "SOUTIEN");
    setOfferKind(offer.offerKind || "UNITE");
    setUnitFormat(offer.unitFormat || "COURS_TD");
    setDurationType(offer.durationType || "MENSUEL");
    setLevelCode(offer.levelCode || levels[0]?.code || "3AS");
    setPriceDa(Number(offer.priceDa) || 0);
    setSessionsCount(Number(offer.sessionsCount) || 4);
    setHoursPerWeek(Number(offer.hoursPerWeek) || 2);
    setScheduleSummary(offer.scheduleSummary || "");
    setSubjectIds((offer.offerSubjects || []).map((os: any) => os.subjectId || os.subject?.id).filter(Boolean));
    setStatus(offer.status || "ACTIF");
    setRecommended(Boolean(offer.recommended));
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!code.trim() || !title.trim() || !description.trim()) {
      setErrorMsg("Code, intitulé et description sont obligatoires.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        trainingType,
        offerKind,
        unitFormat,
        durationType,
        levelCode,
        priceDa: Number(priceDa),
        sessionsCount: Number(sessionsCount),
        hoursPerWeek: Number(hoursPerWeek),
        scheduleSummary: scheduleSummary.trim() || null,
        subjectIds,
        status,
        recommended,
      };

      if (editing) {
        await gatewayFetch(`/catalogue/offers/${editing.id}`, {
          method: "PATCH",
          token,
          body: JSON.stringify(payload),
        });
        showToast("Offre mise à jour avec succès !");
      } else {
        await gatewayFetch("/catalogue/offers", {
          method: "POST",
          token,
          body: JSON.stringify(payload),
        });
        showToast("Nouvelle offre ajoutée au catalogue (DA) !");
      }
      setModalOpen(false);
      await refreshOffers();
    } catch (err: any) {
      setErrorMsg(err?.message || "Erreur lors de l'enregistrement de l'offre.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (offer: any) => {
    const nextStatus = offer.status === "ACTIF" ? "ARCHIVE" : "ACTIF";
    await gatewayFetch(`/catalogue/offers/${offer.id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: nextStatus }),
    });
    showToast(nextStatus === "ACTIF" ? "Offre publiée et visible !" : "Offre archivée (masquée).");
    await refreshOffers();
  };

  const handleDelete = async (offer: any) => {
    if (!confirm(`Supprimer ou archiver l'offre "${offer.title}" ?`)) return;
    await gatewayFetch(`/catalogue/offers/${offer.id}`, {
      method: "DELETE",
      token,
    });
    showToast("Offre supprimée / archivée.");
    await refreshOffers();
  };

  const toggleSubject = (id: string) => {
    setSubjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((o) => {
      if (levelFilter !== "ALL" && o.levelCode !== levelFilter) return false;
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.code} ${o.title} ${o.description} ${o.levelCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [offers, search, levelFilter, statusFilter]);

  const activeCount = offers.filter((o) => o.status === "ACTIF").length;
  const archivedCount = offers.filter((o) => o.status !== "ACTIF").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-navy text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold border border-white/15">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange/10 text-orange text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Catalogue &amp; Tarification (DA)
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Gestion des Offres de Formation
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Créez, modifiez, publiez ou masquez les offres, packs et abonnements affichés aux parents et élèves.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={refreshOffers}
            className="inline-flex items-center gap-2 rounded-2xl bg-white border border-navy/10 hover:bg-slate-50 px-4 py-3 text-xs font-bold text-navy cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Actualiser</span>
          </button>
          <button
            type="button"
            data-testid="new-offer-btn"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-2xl bg-orange hover:bg-orange/90 text-white px-5 py-3 text-xs font-black shadow-md shadow-orange/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle offre (DA)</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Total Offres"
          value={offers.length}
          subtitle="Catalogue établissement"
          icon={Tag}
          color="navy"
        />
        <StatCard
          title="Offres Publiées"
          value={activeCount}
          subtitle="Visibles parents & élèves"
          icon={CheckCircle2}
          color="turquoise"
        />
        <StatCard
          title="Archivées / Masquées"
          value={archivedCount}
          subtitle="Non affichées au catalogue"
          icon={Archive}
          color="orange"
        />
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-3xl p-4 border border-navy/10 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par code, intitulé ou niveau..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#f4f7f9] border border-navy/10 text-xs font-semibold text-navy outline-none focus:border-turquoise"
          />
        </div>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-xl bg-[#f4f7f9] border border-navy/10 px-3.5 py-2.5 text-xs font-bold text-navy cursor-pointer"
        >
          <option value="ALL">Tous les niveaux</option>
          {levels.map((l) => (
            <option key={l.code} value={l.code}>
              {l.code} — {l.labelFr}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl bg-[#f4f7f9] border border-navy/10 px-3.5 py-2.5 text-xs font-bold text-navy cursor-pointer"
        >
          <option value="ALL">Tous statuts</option>
          <option value="ACTIF">Publiées (ACTIF)</option>
          <option value="ARCHIVE">Archivées</option>
        </select>
      </div>

      {/* Grille d'offres */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/10 text-navy/50 text-sm font-semibold">
          Aucune offre ne correspond à vos critères.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((offer) => {
            const isActive = offer.status === "ACTIF";
            return (
              <div
                key={offer.id}
                data-testid={`admin-offer-${offer.code}`}
                className={`bg-white rounded-3xl p-5 border shadow-sm flex flex-col justify-between gap-4 transition-all ${
                  isActive ? "border-navy/10 hover:shadow-md" : "border-slate-200 opacity-75"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-black bg-[#f4f7f9] text-navy px-2.5 py-1 rounded-lg border border-navy/10">
                      {offer.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {offer.recommended && (
                        <span className="rounded-full bg-orange/15 text-orange px-2 py-0.5 text-[9px] font-black uppercase">
                          Populaire
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                          isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {isActive ? "Publiée" : "Archivée"}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-black text-navy leading-snug">{offer.title}</h3>
                  <p className="text-xs text-navy/60 line-clamp-2">{offer.description}</p>

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded-lg bg-blue-50 text-sky-900 px-2 py-0.5">
                      {offer.levelCode}
                    </span>
                    <span className="rounded-lg bg-teal-50 text-teal-800 px-2 py-0.5">
                      {offer.offerKind}
                    </span>
                    <span className="rounded-lg bg-slate-100 text-navy px-2 py-0.5">
                      {offer.sessionsCount} séance(s) • {offer.hoursPerWeek}h/sem
                    </span>
                  </div>

                  {offer.scheduleSummary && (
                    <div className="text-[11px] text-navy/60 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-turquoise shrink-0" />
                      <span className="truncate">{offer.scheduleSummary}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-navy/10 flex items-center justify-between gap-2">
                  <div className="text-lg font-black text-orange">{formatDa(offer.priceDa)}</div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(offer)}
                      className="rounded-xl bg-[#f4f7f9] hover:bg-slate-200 border border-navy/10 px-2.5 py-1.5 text-[10px] font-black text-navy cursor-pointer"
                      title={isActive ? "Masquer du catalogue" : "Publier au catalogue"}
                    >
                      {isActive ? "Masquer" : "Publier"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(offer)}
                      className="p-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-dark cursor-pointer"
                      title="Modifier"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid={`delete-offer-${offer.code}`}
                      onClick={() => handleDelete(offer)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      title="Supprimer / Archiver"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale Création / Édition */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1a2e3b]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-navy/10 space-y-4 my-6 max-h-[92vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-navy/10 pb-3">
              <h3 className="text-lg font-black text-navy">
                {editing ? `Modifier l'offre ${editing.code}` : "Nouvelle offre de formation (DA)"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-rose-700 font-bold">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-navy block mb-1">Code unique *</label>
                <input
                  data-testid="offer-code-input"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-mono font-bold uppercase"
                  placeholder="PACK-BAC-SCI"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-navy block mb-1">Intitulé de l&apos;offre *</label>
                <input
                  data-testid="offer-title-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-semibold"
                  placeholder="Ex: Pack Excellence 3AS BAC Sciences"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-navy block mb-1">Description *</label>
              <textarea
                data-testid="offer-desc-input"
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-navy/15 px-3 py-2 font-medium"
                placeholder="Objectifs pédagogiques et contenu du pack..."
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="font-bold text-navy block mb-1">Niveau</label>
                <select
                  value={levelCode}
                  onChange={(e) => {
                    const nextLevel = e.target.value;
                    setLevelCode(nextLevel);
                    setSubjectIds((prev) =>
                      prev.filter((id) => {
                        const sub = subjects.find((s) => s.id === id);
                        return sub && sub.levelCode === nextLevel;
                      })
                    );
                  }}
                  className="w-full rounded-xl border border-navy/15 px-2.5 py-2 font-bold bg-white"
                >
                  {levels.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Type</label>
                <select
                  value={trainingType}
                  onChange={(e) => setTrainingType(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-2.5 py-2 font-bold bg-white"
                >
                  {TRAINING_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Formule</label>
                <select
                  value={offerKind}
                  onChange={(e) => setOfferKind(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-2.5 py-2 font-bold bg-white"
                >
                  {OFFER_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Format</label>
                <select
                  value={unitFormat}
                  onChange={(e) => setUnitFormat(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-2.5 py-2 font-bold bg-white"
                >
                  {UNIT_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="font-bold text-navy block mb-1">Tarif (DA) *</label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  required
                  value={priceDa}
                  onChange={(e) => setPriceDa(Number(e.target.value))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-black text-orange"
                />
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Nb. Séances *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={sessionsCount}
                  onChange={(e) => setSessionsCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-black"
                />
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Heures / sem</label>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Durée</label>
                <select
                  value={durationType}
                  onChange={(e) => setDurationType(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-2.5 py-2 font-bold bg-white"
                >
                  {DURATION_TYPES.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-navy block mb-1">Résumé créneaux EDT</label>
                <input
                  value={scheduleSummary}
                  onChange={(e) => setScheduleSummary(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2"
                  placeholder="Dimanche & Mercredi • 17h00 – 19h00"
                />
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Visibilité</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 font-bold bg-white"
                >
                  <option value="ACTIF">Publiée (visible parents &amp; élèves)</option>
                  <option value="ARCHIVE">Archivée (masquée)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-bold text-navy block mb-1.5">
                Matières incluses pour le niveau {levelCode}
              </label>
              {(() => {
                const levelSubjects = subjects.filter((sub) => sub.levelCode === levelCode);
                if (levelSubjects.length === 0) {
                  return (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      Aucune matière n&apos;est encore créée pour le niveau <strong>{levelCode}</strong>. Créez-la d&apos;abord dans <strong>Classes, Matières &amp; Salles</strong>.
                    </div>
                  );
                }
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {levelSubjects.map((sub) => {
                      const checked = subjectIds.includes(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => toggleSubject(sub.id)}
                          className={`rounded-xl px-3 py-1.5 font-bold border cursor-pointer ${
                            checked
                              ? "bg-navy text-white border-navy"
                              : "bg-[#f4f7f9] text-navy border-navy/10 hover:bg-slate-200"
                          }`}
                        >
                          {checked ? "✓ " : ""}{sub.name}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <label className="inline-flex items-center gap-2 font-bold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={recommended}
                onChange={(e) => setRecommended(e.target.checked)}
                className="accent-orange w-4 h-4 rounded"
              />
              <span>Mettre en avant (« Populaire ») dans le catalogue</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl px-4 py-2 font-bold text-navy/60 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                data-testid="submit-offer-btn"
                type="submit"
                disabled={
                  submitting ||
                  subjects.filter((sub) => sub.levelCode === levelCode).length === 0 ||
                  subjectIds.filter((id) =>
                    subjects.some((sub) => sub.id === id && sub.levelCode === levelCode)
                  ).length === 0
                }
                title={
                  subjects.filter((sub) => sub.levelCode === levelCode).length === 0
                    ? `Créez d'abord une matière pour le niveau ${levelCode}`
                    : subjectIds.length === 0
                    ? "Sélectionnez au moins une matière incluse dans l'offre"
                    : ""
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange hover:bg-orange/90 text-white px-5 py-2.5 font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editing ? "Enregistrer" : "Créer l'offre"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
