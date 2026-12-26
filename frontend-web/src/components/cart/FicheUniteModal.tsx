"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Calendar,
  Clock,
  User,
  Award,
  CheckCircle2,
  BookOpen,
  ShoppingBag,
  Star,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCart, OfferItem } from "@/context/CartContext";

export default function FicheUniteModal() {
  const { activeOfferModal, closeOfferModal, addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<"description" | "edt" | "enseignant" | "tarifs" | "avis">("description");
  const [selectedCycle, setSelectedCycle] = useState<"mensuel" | "trimestre" | "unique">("trimestre");
  const [includeExtra, setIncludeExtra] = useState(false);

  if (!activeOfferModal) return null;

  const offer = activeOfferModal;
  const currency = "DA";
  const extraPrice = 1500;

  const handleAddToCart = () => {
    addToCart(offer, selectedCycle, includeExtra);
    closeOfferModal();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeOfferModal}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", stiffness: 350, damping: 30 }}
          className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-gradient-to-r from-blue-50/50 via-white to-teal-50/30">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-100/70 text-blue-800 border border-blue-200">
                  {offer.categoryLabel}
                </span>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                  {offer.levelLabel}
                </span>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
                  {offer.formatLabel}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {offer.title}
              </h2>
            </div>

            <button
              onClick={closeOfferModal}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Onglets */}
          <div className="flex border-b border-slate-200 bg-slate-50/60 px-6 gap-2 sm:gap-4 overflow-x-auto text-xs font-bold scrollbar-none">
            {[
              { id: "description", label: "Description" },
              { id: "edt", label: "Emploi du temps" },
              { id: "enseignant", label: "Enseignant" },
              { id: "tarifs", label: "Tarifs & Formules" },
              { id: "avis", label: "Avis & Témoignages" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-1 border-b-2 font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Corps de l'onglet (Scrollable) */}
          <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm text-slate-600">
            {activeTab === "description" && (
              <div className="space-y-5">
                <p className="text-base text-slate-700 leading-relaxed font-medium">
                  {offer.description}
                </p>

                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span>Objectifs pédagogiques &amp; Compétences visées</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {offer.objectives.map((obj, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-100 flex items-center gap-3">
                    <Clock className="w-5 h-5 text-blue-600 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-500">Volume</div>
                      <div className="text-xs font-bold text-slate-900">{offer.durationLabel}</div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-teal-50/50 border border-teal-100 flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-teal-600 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-500">Rythme</div>
                      <div className="text-xs font-bold text-slate-900">Hebdomadaire</div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-500">Replays</div>
                      <div className="text-xs font-bold text-slate-900">Inclus &amp; illimités</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "edt" && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Créneau officiel réservé</h4>
                    <p className="text-sm font-black text-blue-800 mt-1">{offer.schedule}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Les cours ont lieu en présentiel au centre (Paris / Boulogne / Montreuil) ou en visio HD directe avec replays archivés.
                    </p>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="bg-slate-100/70 px-4 py-2 text-xs font-bold text-slate-700">
                    Déroulement type d&apos;une séance (1h30)
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">1. Retour sur les devoirs &amp; questions</span>
                      <span className="text-slate-500 font-mono">15 min</span>
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">2. Synthèse de cours &amp; points clés</span>
                      <span className="text-slate-500 font-mono">30 min</span>
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">3. Pratique guidée &amp; exercices de type examen</span>
                      <span className="text-slate-500 font-mono">35 min</span>
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">4. Bilan individuel &amp; consignes du prochain cours</span>
                      <span className="text-slate-500 font-mono">10 min</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "enseignant" && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shrink-0 shadow-md">
                    {offer.teacher.name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{offer.teacher.name}</h3>
                    <p className="text-xs text-blue-600 font-semibold">{offer.teacher.role}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{offer.teacher.experience} • Diplômé d&apos;État</p>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-2">
                  <p>
                    Nos enseignants sont rigoureusement sélectionnés pour leur pédagogie bienveillante, leur maîtrise des programmes scolaires officiels de l&apos;Éducation Nationale et leur capacité à redonner confiance aux élèves.
                  </p>
                  <p>
                    Chaque séance donne lieu à une observation personnalisée transmise directement aux parents sur l&apos;espace numérique.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "tarifs" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedCycle("trimestre")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      selectedCycle === "trimestre"
                        ? "border-blue-600 bg-blue-50/50"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Formule Trimestre (12 sem.)</span>
                      <span className="text-[10px] font-black uppercase text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                        Recommandé (-10%)
                      </span>
                    </div>
                    <div className="text-xl font-black text-blue-700 mt-2">
                      {(offer.quarterlyRate || offer.price * 3).toLocaleString("fr-FR")} {currency}
                    </div>
                    <div className="text-[11px] text-slate-500">Soit env. {Math.round((offer.quarterlyRate || offer.price * 3) / 12).toLocaleString("fr-FR")} {currency} / séance</div>
                  </div>

                  <div
                    onClick={() => setSelectedCycle("mensuel")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      selectedCycle === "mensuel"
                        ? "border-blue-600 bg-blue-50/50"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Abonnement Mensuel</span>
                      <span className="text-[10px] font-bold text-slate-500">Sans engagement</span>
                    </div>
                    <div className="text-xl font-black text-slate-900 mt-2">
                      {(offer.monthlyRate || offer.price).toLocaleString("fr-FR")} {currency} <span className="text-xs font-normal text-slate-500">/ mois</span>
                    </div>
                    <div className="text-[11px] text-slate-500">Prélèvement automatique mensuel</div>
                  </div>
                </div>

                {/* Option Upsell Ressources */}
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="extra-res"
                      checked={includeExtra}
                      onChange={(e) => setIncludeExtra(e.target.checked)}
                      className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 cursor-pointer"
                    />
                    <label htmlFor="extra-res" className="cursor-pointer">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>Pack Ressources Pédagogiques Approfondies</span>
                        <span className="text-[10px] font-black uppercase bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded">
                          +{extraPrice} {currency}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Débloque 50+ fiches de synthèse premium, corrigés vidéos détaillés et annales blanches exclusives.
                      </p>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "avis" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-900 rounded-2xl text-xs font-bold border border-emerald-200">
                  <Star className="w-4 h-4 fill-emerald-600 text-emerald-600 shrink-0" />
                  <span>Note moyenne : 4.9/5 basée sur 142 évaluations d&apos;élèves et parents</span>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900">Sophie M. (Parent d&apos;élève de 3e)</span>
                      <span className="text-amber-500 font-bold">★★★★★</span>
                    </div>
                    <p className="text-xs text-slate-600 italic">
                      « Mon fils a gagné 4 points en maths en seulement un trimestre. Les fiches de Karim sont d&apos;une clarté exemplaire. »
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900">Thomas D. (Élève en Terminale)</span>
                      <span className="text-amber-500 font-bold">★★★★★</span>
                    </div>
                    <p className="text-xs text-slate-600 italic">
                      « Les cours m&apos;ont permis d&apos;aborder les épreuves du bac avec un vrai calme. Je recommande les yeux fermés. »
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Modal Action */}
          <div className="p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-slate-500 uppercase font-bold">Tarif sélectionné</div>
              <div className="text-xl font-black text-blue-700">
                {selectedCycle === "trimestre"
                  ? `${(offer.quarterlyRate || offer.price * 3).toLocaleString("fr-FR")} ${currency} / trimestre`
                  : `${(offer.monthlyRate || offer.price).toLocaleString("fr-FR")} ${currency} / mois`}
                {includeExtra && <span className="text-xs text-amber-700 font-semibold ml-1">(+{extraPrice} {currency} pack)</span>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={closeOfferModal}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Continuer à explorer
              </button>
              <button
                onClick={handleAddToCart}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Mettre dans le panier</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

