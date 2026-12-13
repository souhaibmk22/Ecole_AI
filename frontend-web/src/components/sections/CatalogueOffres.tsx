"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Sparkles,
  Calendar,
  Clock,
  User,
  ShoppingBag,
  ArrowRight,
  BookOpen,
  ChevronRight,
  GraduationCap,
  MapPin,
  Flame,
  Star,
  RotateCcw,
} from "lucide-react";
import { useCart, OfferItem, mapOfferDtoToItem } from "@/context/CartContext";
import { apiFetch, formatDa, OfferDto } from "@/lib/api";

const CATEGORIES = [
  { id: "all", label: "Toutes les offres" },
  { id: "SOUTIEN", label: "Soutien scolaire" },
  { id: "INITIALE", label: "Formation initiale" },
  { id: "CONTINUE", label: "Formation continue" },
];

const NIVEAUX = [
  { id: "all", label: "Tous niveaux (Algérie)" },
  { id: "4AM", label: "4AM (BEM)" },
  { id: "3AS", label: "3AS (BAC)" },
  { id: "ADULTE", label: "Adulte / Continue" },
];

const FORMATS = [
  { id: "all", label: "Unité & Packs" },
  { id: "UNITE", label: "À l'unité" },
  { id: "PACKAGE", label: "Packages combinés" },
  { id: "ABONNEMENT", label: "Abonnements" },
];

const UPCOMING_EVENTS = [
  {
    code: "PACK-BAC-SCI",
    title: "Pack Réussite BAC Sciences Exp. : Rentrée Intensive",
    date: "Ce Samedi • 09h00",
    location: "Campus Sidi Bel Abbès & En ligne",
  },
  {
    code: "PACK-BEM-4AM",
    title: "Stage Prépa BEM (4AM) : Vacances d'Hiver",
    date: "Vacances • 09h00 - 12h00",
    location: "Salle Ibn Khaldoun (SBA)",
  },
  {
    code: "CONT-PYTHON-IA",
    title: "Atelier Formation Continue : Python & IA",
    date: "Samedi • 13h30",
    location: "Labo Info 01 (SBA)",
  },
];

export default function CatalogueOffres() {
  const { openOfferModal, addToCart } = useCart();

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedNiveau, setSelectedNiveau] = useState("all");
  const [selectedFormat, setSelectedFormat] = useState("all");
  const [addedItemNotification, setAddedItemNotification] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OfferDto[]>("/catalogue/offers")
      .then((res) => setOffers(res.map(mapOfferDtoToItem)))
      .catch((e) => setError(e.message || "Erreur chargement catalogue"))
      .finally(() => setLoading(false));
  }, []);

  const filteredOffers = useMemo(() => {
    return offers.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.levelLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchCat = selectedCategory === "all" || item.category === selectedCategory;
      const matchNiv = selectedNiveau === "all" || item.level === selectedNiveau;
      const matchFmt = selectedFormat === "all" || item.offerKind === selectedFormat;
      return matchQuery && matchCat && matchNiv && matchFmt;
    });
  }, [offers, searchQuery, selectedCategory, selectedNiveau, selectedFormat]);

  const handleQuickAdd = (offer: OfferItem) => {
    addToCart(offer, "mensuel", false);
    setAddedItemNotification(offer.title);
    setTimeout(() => setAddedItemNotification(null), 2800);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedNiveau("all");
    setSelectedFormat("all");
  };

  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCategory !== "all" ||
    selectedNiveau !== "all" ||
    selectedFormat !== "all";

  return (
    <section id="catalogue" className="py-20 md:py-28 bg-slate-50/70 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Catalogue &amp; Inscriptions à la carte (Dinars DA)</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Catalogue des offres d&apos;enseignement
          </h2>
          <p className="text-base text-slate-600 mt-2 font-normal leading-relaxed">
            Sélectionnez vos unités, packages BEM/BAC ou formations continues selon votre niveau scolaire en Algérie.
          </p>
        </div>

        {/* Barre de Recherche & Filtres */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/90 mb-10 space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher une matière, un pack (ex: BAC, BEM, Mathématiques, Python...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-400"
              />
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === c.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {NIVEAUX.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedNiveau(n.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedNiveau === n.id
                      ? "bg-teal-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFormat(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedFormat === f.id
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Grille des offres */}
          <div className="lg:col-span-8">
            {loading ? (
              <div className="bg-white rounded-3xl p-12 text-center text-slate-500 border border-slate-200">
                Chargement du catalogue en Dinars (DA) depuis MS-Catalogue...
              </div>
            ) : error ? (
              <div className="bg-red-50 rounded-3xl p-8 text-center text-red-700 border border-red-200">
                {error}
              </div>
            ) : filteredOffers.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
                <p className="text-sm font-bold text-slate-700">Aucune offre ne correspond à vos critères.</p>
                <button onClick={resetFilters} className="mt-3 text-xs font-bold text-blue-600 hover:underline cursor-pointer">
                  Voir toutes les offres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredOffers.map((offer) => (
                  <motion.div
                    key={offer.id}
                    data-testid={`offer-card-${offer.code}`}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm hover:shadow-xl hover:border-blue-200 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          {offer.categoryLabel}
                        </span>
                        {offer.recommended && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>Populaire</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-black text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                        {offer.title}
                      </h3>
                      {offer.titleAr && (
                        <div className="text-xs text-slate-500 font-semibold mt-0.5" dir="rtl">
                          {offer.titleAr}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-teal-700 mt-2">
                        <span className="inline-flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5" /> {offer.levelLabel}
                        </span>
                        <span>•</span>
                        <span>{offer.offerKind}</span>
                      </div>

                      <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-3">
                        {offer.description}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate">{offer.schedule}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>{offer.durationLabel}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{offer.teacher.name}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        {offer.originalPrice && (
                          <span className="block text-[11px] line-through text-slate-400">
                            {formatDa(offer.originalPrice)}
                          </span>
                        )}
                        <div className="text-xl font-black text-slate-900">
                          {formatDa(offer.price)}{" "}
                          <span className="text-[11px] font-semibold text-slate-500">/ {offer.priceUnit}</span>
                        </div>
                        <div className="text-[10px] font-bold text-teal-700">
                          {offer.durationLabel}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openOfferModal(offer)}
                          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Voir la fiche unité"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        <button
                          data-testid={`add-offer-${offer.code}`}
                          onClick={() => handleQuickAdd(offer)}
                          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>+ Panier</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar Droite (Exactement comme monecolenlive) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-900">
                <Flame className="w-4 h-4 text-amber-500" />
                <span>Prochaines sessions SBA</span>
              </div>

              <div className="space-y-3">
                {UPCOMING_EVENTS.map((event, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      const matched = offers.find((o) => o.code === event.code) || offers[0];
                      if (matched) openOfferModal(matched);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 transition-all group cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                        {event.title}
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                      <span className="font-semibold text-slate-700">{event.date}</span>
                      <span>•</span>
                      <span>{event.location}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-900 via-blue-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-teal-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>Sur-mesure</span>
              </div>
              <div>
                <h4 className="text-lg font-black leading-tight">
                  Besoin d&apos;un cours particulier individualisé ?
                </h4>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Sélectionnez la matière, le niveau (4AM, 3AS...) et vos créneaux. Attribution d&apos;un professeur sous 24h.
                </p>
              </div>
              <a
                href="#contact"
                className="w-full py-3 px-4 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs text-center flex items-center justify-center gap-1.5 shadow-lg transition-all"
              >
                <span>Demander un cours particulier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span>Nos campus à Sidi Bel Abbès</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                  <span><strong>Siège Macta :</strong> Bd de la Macta, Sidi Bel Abbès</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                  <span><strong>Pôle Sciences Gambetta :</strong> Cité Gambetta, SBA</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                  <span><strong>Labo Info &amp; En Ligne :</strong> Classe Virtuelle Jitsi</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {addedItemNotification && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-800 flex items-center gap-3 text-xs"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">✓</div>
            <div>
              <div className="font-bold">Ajouté au panier !</div>
              <div className="text-[11px] text-slate-300 truncate max-w-xs">{addedItemNotification}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
