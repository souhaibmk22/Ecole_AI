"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Calendar,
  Clock,
  CheckCircle2,
  ShoppingBag,
  Star,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCart, EXTRA_RESOURCES_PRICE_DA } from "@/context/CartContext";
import { formatDa } from "@/lib/api";

export default function FicheUniteModal() {
  const { activeOfferModal, closeOfferModal, addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<"description" | "edt" | "enseignant" | "tarifs" | "avis">("description");
  const [selectedCycle, setSelectedCycle] = useState<"mensuel" | "trimestre" | "unique">("mensuel");
  const [includeExtra, setIncludeExtra] = useState(false);

  if (!activeOfferModal) return null;

  const offer = activeOfferModal;
  const trimPrice = offer.quarterlyRate || Math.round(offer.price * 3 * 0.9);
  const mensPrice = offer.monthlyRate || offer.price;

  const handleAddToCart = () => {
    addToCart(offer, selectedCycle, includeExtra);
    closeOfferModal();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeOfferModal}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", stiffness: 350, damping: 30 }}
          className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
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
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{offer.title}</h2>
            </div>

            <button
              onClick={closeOfferModal}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex border-b border-slate-200 bg-slate-50/60 px-6 gap-4 overflow-x-auto text-xs font-bold">
            {[
              { id: "description", label: "Description" },
              { id: "edt", label: "Emploi du temps" },
              { id: "enseignant", label: "Enseignant" },
              { id: "tarifs", label: "Tarifs (DA)" },
              { id: "avis", label: "Avis" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-1 border-b-2 font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm text-slate-600">
            {activeTab === "description" && (
              <div className="space-y-5">
                <p className="text-base text-slate-700 leading-relaxed font-medium">{offer.description}</p>
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span>Objectifs pédagogiques (Programme MEN)</span>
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
                      <div className="text-[10px] uppercase font-bold text-slate-500">Horaires</div>
                      <div className="text-xs font-bold text-slate-900">{offer.schedule}</div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-500">Supports</div>
                      <div className="text-xs font-bold text-slate-900">Classe inversée incluse</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "edt" && (
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 flex items-start gap-3">
                <Clock className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Créneau officiel réservé</h4>
                  <p className="text-sm font-black text-blue-800 mt-1">{offer.schedule}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    En présentiel au campus de Sidi Bel Abbès ou en visioconférence interactive Jitsi.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "enseignant" && (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shrink-0 shadow-md">
                  {offer.teacher.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{offer.teacher.name}</h3>
                  <p className="text-xs text-blue-600 font-semibold">{offer.teacher.role}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{offer.teacher.experience}</p>
                </div>
              </div>
            )}

            {activeTab === "tarifs" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedCycle("mensuel")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      selectedCycle === "mensuel" ? "border-blue-600 bg-blue-50/50" : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">Formule Mensuelle</div>
                    <div className="text-xl font-black text-slate-900 mt-2">{formatDa(mensPrice)}</div>
                  </div>
                  <div
                    onClick={() => setSelectedCycle("trimestre")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      selectedCycle === "trimestre" ? "border-blue-600 bg-blue-50/50" : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Formule Trimestre</span>
                      <span className="text-[10px] font-black uppercase text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                        -10%
                      </span>
                    </div>
                    <div className="text-xl font-black text-blue-700 mt-2">{formatDa(trimPrice)}</div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="extra-res"
                    checked={includeExtra}
                    onChange={(e) => setIncludeExtra(e.target.checked)}
                    className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 cursor-pointer"
                  />
                  <label htmlFor="extra-res" className="cursor-pointer">
                    <div className="text-xs font-bold text-slate-900">
                      Pack Annales &amp; Fiches Premium (+{formatDa(EXTRA_RESOURCES_PRICE_DA)})
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Polycopiés imprimés + accès aux sujets types corrigés BEM/BAC.
                    </p>
                  </label>
                </div>
              </div>
            )}

            {activeTab === "avis" && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-900 rounded-2xl text-xs font-bold border border-emerald-200">
                <Star className="w-4 h-4 fill-emerald-600 text-emerald-600 shrink-0" />
                <span>Note moyenne : 4.9/5 basée sur les retours des familles à Sidi Bel Abbès</span>
              </div>
            )}
          </div>

          <div className="p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-slate-500 uppercase font-bold">Tarif sélectionné</div>
              <div className="text-xl font-black text-blue-700">
                {formatDa((selectedCycle === "trimestre" ? trimPrice : mensPrice) + (includeExtra ? EXTRA_RESOURCES_PRICE_DA : 0))}
              </div>
            </div>
            <button
              onClick={handleAddToCart}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Mettre dans le panier</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
