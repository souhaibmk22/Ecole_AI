"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";
import { ParentChildInfo } from "@/lib/types";
import ParentChildSelector from "@/components/platform/ParentChildSelector";

interface ParentCatalogueClientViewProps {
  offers: any[];
  parentId: string;
  childrenList: ParentChildInfo[];
  initialEnrolledByChild: Record<string, string[]>;
  token?: string | null;
}

export default function ParentCatalogueClientView({
  offers,
  parentId,
  childrenList,
  initialEnrolledByChild,
  token,
}: ParentCatalogueClientViewProps) {
  const [selectedChildId, setSelectedChildId] = useState<string>(childrenList[0]?.id || "");
  const activeChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const childLevel = useMemo(() => {
    const className = (activeChild as any)?.className || "";
    const match = className.match(
      /\b(1AP|2AP|3AP|4AP|5AP|1AM|2AM|3AM|4AM|1AS|2AS|3AS|ADULTE)\b/i
    );
    return (match?.[1] || "").toUpperCase();
  }, [activeChild]);

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>(childLevel || "ALL");
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [enrolledByChild, setEnrolledByChild] =
    useState<Record<string, string[]>>(initialEnrolledByChild);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const currentEnrolledIds = enrolledByChild[selectedChildId] || [];

  const levels = useMemo(() => {
    const set = new Set<string>();
    offers.forEach((o) => {
      if (o.levelCode) set.add(String(o.levelCode).toUpperCase());
    });
    return Array.from(set).sort();
  }, [offers]);

  const kinds = useMemo(() => {
    const set = new Set<string>();
    offers.forEach((o) => {
      if (o.offerKind) set.add(String(o.offerKind).toUpperCase());
    });
    return Array.from(set).sort();
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((o) => {
      const matchLevel =
        levelFilter === "ALL" || String(o.levelCode || "").toUpperCase() === levelFilter;
      const matchKind =
        kindFilter === "ALL" || String(o.offerKind || "").toUpperCase() === kindFilter;
      const matchSearch =
        !q ||
        `${o.title || ""} ${o.description || ""} ${o.code || ""} ${o.levelCode || ""}`
          .toLowerCase()
          .includes(q);
      return matchLevel && matchKind && matchSearch;
    });
  }, [offers, levelFilter, kindFilter, search]);

  const handleRequestEnroll = async (offer: any) => {
    if (!selectedChildId) {
      setFeedback({ ok: false, msg: "Aucun enfant rattaché à votre compte." });
      return;
    }
    setEnrollingId(offer.id);
    setFeedback(null);
    try {
      const res = await gatewayFetch<any>("/enrollments", {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId: selectedChildId,
          parentId,
          offerIds: [offer.id],
          paymentMode: "COMPTANT",
        }),
      });
      setEnrolledByChild((prev) => ({
        ...prev,
        [selectedChildId]: Array.from(new Set([...(prev[selectedChildId] || []), offer.id])),
      }));
      setFeedback({
        ok: true,
        msg: `Inscription demandée pour ${activeChild?.firstName || "votre enfant"} (${res?.reference || "en attente"}). L'administration validera le dossier dès réception du règlement.`,
      });
      setSelectedOffer(null);
    } catch (err: any) {
      setFeedback({
        ok: false,
        msg: err?.message || "Impossible d'envoyer la demande d'inscription.",
      });
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* En-tête */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-navy/60 hover:text-navy mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour au tableau de bord
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-[10px] font-black uppercase tracking-wider border border-teal-200/70">
              <Sparkles className="w-3.5 h-3.5 text-turquoise" />
              Catalogue des Offres
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Inscrire {activeChild?.firstName || "mon enfant"} à une offre
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Parcourez les packs, unités et stages disponibles sans quitter votre espace parent.
          </p>
        </div>

        {childrenList.length > 0 && (
          <ParentChildSelector
            childrenList={childrenList}
            selectedChildId={selectedChildId}
            onSelectChild={(id) => {
              setSelectedChildId(id);
              setFeedback(null);
            }}
          />
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
            feedback.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une matière, un pack, un stage..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-navy/10 text-xs font-medium text-navy outline-none focus:border-turquoise focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-xl bg-slate-50 border border-navy/10 px-3 py-2.5 text-xs font-bold text-navy outline-none focus:border-turquoise"
          >
            <option value="ALL">Tous les niveaux</option>
            {levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                Niveau {lvl}
              </option>
            ))}
          </select>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="rounded-xl bg-slate-50 border border-navy/10 px-3 py-2.5 text-xs font-bold text-navy outline-none focus:border-turquoise"
          >
            <option value="ALL">Tous les types</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grille d'offres */}
      {filteredOffers.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-navy/15 text-navy/55 text-sm font-medium">
          Aucune offre trouvée pour ce filtre. Essayez « Tous les niveaux ».
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOffers.map((offer) => {
            const isEnrolled = currentEnrolledIds.includes(offer.id);
            return (
              <div
                key={offer.id}
                className="bg-white rounded-3xl border border-navy/10 shadow-sm hover:shadow-md hover:border-turquoise/50 transition-all p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-sky-900">
                      <Tag className="w-3 h-3" />
                      {offer.levelCode || "Tous"} • {offer.offerKind || "Offre"}
                    </span>
                    {isEnrolled && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        Inscrit
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-navy leading-snug">{offer.title}</h3>
                  {offer.description && (
                    <p className="text-xs text-navy/60 line-clamp-2 leading-relaxed">
                      {offer.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-navy/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-lg font-black text-orange">
                      {formatDa(offer.priceDa || 0)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-teal-dark bg-teal-50 px-2.5 py-1 rounded-lg">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      {offer.sessionsCount || 0} séance(s)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOffer(offer)}
                    className={`w-full py-2.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                      isEnrolled
                        ? "bg-slate-100 hover:bg-slate-200 text-navy"
                        : "bg-navy hover:bg-navy/90 text-white"
                    }`}
                  >
                    {isEnrolled ? "Voir les détails" : `Inscrire ${activeChild?.firstName || "mon enfant"}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale détail offre */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-navy/10 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-sky-900 mb-2">
                  {selectedOffer.levelCode || "Tous niveaux"} • {selectedOffer.offerKind || "Offre"}
                </span>
                <h2 className="text-xl font-black text-navy">{selectedOffer.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-navy/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedOffer.description && (
              <p className="text-xs text-navy/75 leading-relaxed bg-slate-50 rounded-2xl p-4 border border-navy/5">
                {selectedOffer.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-orange/10 p-3.5 border border-orange/20">
                <span className="text-[10px] font-black uppercase text-orange/80 block">Tarif</span>
                <span className="text-xl font-black text-orange">
                  {formatDa(selectedOffer.priceDa || 0)}
                </span>
              </div>
              <div className="rounded-2xl bg-teal-50 p-3.5 border border-teal-200/70">
                <span className="text-[10px] font-black uppercase text-teal-dark/70 block">Volume</span>
                <span className="text-xl font-black text-teal-dark">
                  {selectedOffer.sessionsCount || 0} séance(s)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy cursor-pointer"
              >
                Fermer
              </button>
              {!currentEnrolledIds.includes(selectedOffer.id) && (
                <button
                  type="button"
                  disabled={enrollingId === selectedOffer.id}
                  onClick={() => handleRequestEnroll(selectedOffer)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy hover:bg-navy/90 disabled:opacity-60 text-xs font-black text-white cursor-pointer"
                >
                  {enrollingId === selectedOffer.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Confirmer la demande</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
