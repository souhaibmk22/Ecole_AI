"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Sparkles,
  Calendar,
  Clock,
  User,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  ChevronRight,
  GraduationCap,
  MapPin,
  Flame,
  Star,
  RotateCcw,
} from "lucide-react";
import { useCart, OfferItem } from "@/context/CartContext";
import { MOCK_CATALOGUE_OFFERS, MOCK_RECOMMENDED_EVENTS } from "@/lib/mock/catalogueData";
import { fetchCatalogueOffersAction } from "@/components/cart/actions";

const CATEGORIES = [
  { id: "all", label: "Toutes les offres" },
  { id: "soutien_regulier", label: "Soutien régulier" },
  { id: "stage_intensif", label: "Stage intensif" },
  { id: "preparation_examens", label: "Préparation examens" },
  { id: "cours_particulier", label: "Cours particulier" },
];

const NIVEAUX = [
  { id: "all", label: "Tous niveaux" },
  { id: "primaire", label: "Primaire" },
  { id: "college", label: "Collège" },
  { id: "lycee", label: "Lycée" },
  { id: "superieur", label: "Supérieur" },
];

const MATIERES = [
  { id: "all", label: "Toutes matières" },
  { id: "Mathématiques", label: "Mathématiques" },
  { id: "Physique-Chimie", label: "Physique-Chimie" },
  { id: "Français", label: "Français" },
  { id: "Anglais", label: "Anglais" },
  { id: "Méthodologie", label: "Méthodologie" },
];

export default function CatalogueOffres() {
  const { openOfferModal, addToCart } = useCart();

  const [offersSource, setOffersSource] = useState<OfferItem[]>(MOCK_CATALOGUE_OFFERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedNiveau, setSelectedNiveau] = useState("all");
  const [selectedMatiere, setSelectedMatiere] = useState("all");
  const [addedItemNotification, setAddedItemNotification] = useState<string | null>(null);

  // Chargement dynamique depuis ms-catalogue via l'API Gateway (:4000/api/catalogue/offers)
  useEffect(() => {
    fetchCatalogueOffersAction().then((res) => {
      if (res.success && res.offers.length > 0) {
        setOffersSource(res.offers);
      }
    });
  }, []);

  // Filtrage dynamique
  const filteredOffers = useMemo(() => {
    return offersSource.filter((item) => {
      // Recherche textuelle
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.levelLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);

      // Filtre catégorie
      const matchCat =
        selectedCategory === "all" || item.category === selectedCategory;

      // Filtre niveau
      const matchNiv =
        selectedNiveau === "all" || item.level === selectedNiveau;

      // Filtre matière
      const matchMat =
        selectedMatiere === "all" || item.subject.toLowerCase().includes(selectedMatiere.toLowerCase());

      return matchQuery && matchCat && matchNiv && matchMat;
    });
  }, [offersSource, searchQuery, selectedCategory, selectedNiveau, selectedMatiere]);

  const handleQuickAdd = (offer: OfferItem) => {
    addToCart(offer);
    setAddedItemNotification(offer.title);
    setTimeout(() => {
      setAddedItemNotification(null);
    }, 2800);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedNiveau("all");
    setSelectedMatiere("all");
  };

  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCategory !== "all" ||
    selectedNiveau !== "all" ||
    selectedMatiere !== "all";

  return (
    <section id="catalogue" className="py-20 md:py-28 bg-slate-50/70 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Catalogue &amp; Inscriptions à la carte</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Catalogue des offres d&apos;enseignement
          </h2>
          <p className="text-base text-slate-600 mt-2 font-normal leading-relaxed">
            Trouvez le cours ou le stage qui correspond parfaitement aux objectifs de votre enfant grâce aux filtres par niveau, matière et rythme.
          </p>
        </div>

        {/* Barre de Recherche & Filtres Rapides */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/90 mb-10 space-y-5">
          {/* Ligne 1 : Input Recherche + Reset */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une offre (ex: Maths 3e, Stage Bac, Grand Oral...)"
                className="w-full text-xs font-semibold pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser les filtres</span>
              </button>
            )}
          </div>

          {/* Ligne 2 : Filtres par Catégorie (Pills) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5" />
              <span>Format &amp; Catégorie :</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ligne 3 : Sous-filtres Niveau et Matière */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Niveau scolaire :
              </label>
              <div className="flex flex-wrap gap-1.5">
                {NIVEAUX.map((niv) => (
                  <button
                    key={niv.id}
                    onClick={() => setSelectedNiveau(niv.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedNiveau === niv.id
                        ? "bg-teal-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {niv.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Matière :
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MATIERES.map((mat) => (
                  <button
                    key={mat.id}
                    onClick={() => setSelectedMatiere(mat.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedMatiere === mat.id
                        ? "bg-indigo-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {mat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Grille principale : Offres (8 col) + Sidebar Événements & Particuliers (4 col) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Colonne Principale : Cartes des cours (8 col) */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>
                {filteredOffers.length} {filteredOffers.length > 1 ? "offres disponibles" : "offre disponible"}
              </span>
              <span>Tri par pertinence</span>
            </div>

            {filteredOffers.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                  <Search className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Aucun cours ne correspond à vos filtres
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Essayez de réinitialiser vos critères de recherche ou demandez un accompagnement sur mesure.
                  </p>
                </div>
                <button
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  Afficher toutes les offres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredOffers.map((offer) => (
                  <motion.div
                    key={offer.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-blue-300 transition-all flex flex-col justify-between group relative"
                  >
                    {/* Badge recommandé */}
                    {offer.recommended && (
                      <div className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                        <Flame className="w-3 h-3" />
                        <span>Populaire</span>
                      </div>
                    )}

                    <div>
                      {/* Tags supérieurs */}
                      <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
                        <span className="text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                          {offer.categoryLabel}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          {offer.levelLabel}
                        </span>
                      </div>

                      {/* Titre */}
                      <h3 className="text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                        {offer.title}
                      </h3>

                      {/* Description courte */}
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {offer.description}
                      </p>

                      {/* Info Créneau & Enseignant */}
                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                        <div className="flex items-center gap-2 text-slate-700 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate">{offer.schedule}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span className="truncate">{offer.teacher.name} • {offer.teacher.experience}</span>
                        </div>
                      </div>
                    </div>

                    {/* Prix & Boutons d'Action */}
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium uppercase">Tarif formule</div>
                        <div className="text-lg font-black text-slate-900 leading-none">
                          {offer.price.toLocaleString("fr-FR")} DA{" "}
                          <span className="text-xs font-semibold text-slate-500">
                            / {offer.priceUnit}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openOfferModal(offer)}
                          className="px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        >
                          Voir la fiche
                        </button>
                        <button
                          onClick={() => handleQuickAdd(offer)}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/30 transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Panier</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Colonne Latérale : Événements recommandés & Demande sur-mesure (4 col) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Widget 1 : Événements Recommandés (Fidèle à la maquette) */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/90 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Événements recommandés
                  </h3>
                  <p className="text-[11px] text-slate-500">Prochaines sessions à ne pas manquer</p>
                </div>
              </div>

              <div className="space-y-3">
                {MOCK_RECOMMENDED_EVENTS.map((event) => (
                  <div
                    key={event.id}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 transition-all group cursor-pointer"
                    onClick={() => {
                      const matchedOffer = offersSource.find(
                        (o) => o.title.toLowerCase().includes(event.title.split(":")[0].toLowerCase())
                      ) || offersSource[0];
                      openOfferModal(matchedOffer);
                    }}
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

            {/* Widget 2 : Appel à l'action pour Cours Particulier Sur-mesure */}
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
                  Sélectionnez la matière, l&apos;objectif et vos disponibilités. Notre responsable pédagogique attribue le professeur idéal sous 24h.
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

            {/* Widget 3 : Nos 3 centres d'accueil physique */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span>Nos 3 campus d&apos;accueil</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                  <span><strong>Centre Ville (Siège) :</strong> 12 rue des Écoles, Paris 5e</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                  <span><strong>Centre Ouest :</strong> 18 av. Victor Hugo, Boulogne</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                  <span><strong>Centre Est :</strong> 7 av. de la République, Montreuil</span>
                </li>
              </ul>
            </div>

          </div>

        </div>

      </div>

      {/* Notification Toast quand on ajoute un cours */}
      <AnimatePresence>
        {addedItemNotification && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-800 flex items-center gap-3 text-xs"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">
              ✓
            </div>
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
