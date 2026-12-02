"use client";

import { motion } from "framer-motion";
import { Star, Quote, Sparkles } from "lucide-react";

const TEMOIGNAGES = [
  {
    author: "Kamel Zerrouki",
    role: "Parent de Yanis (Terminale 3AS Sciences)",
    location: "Sidi Bel Abbès (22)",
    rating: 5,
    text: "Yanis avait besoin de consolider les maths et la physique pour le BAC. Avec le Pack Réussite à 9 500 DA/mois et le suivi de Prof. Amine, sa moyenne est passée de 10,5 à 15,5/20.",
    tag: "Pack BAC • +5 pts",
  },
  {
    author: "Lina Brahimi",
    role: "Élève en 4e Année Moyenne (4AM)",
    location: "Hai El Badr, SBA",
    rating: 5,
    text: "Le stage intensif de préparation au BEM m'a permis de refaire toutes les annales corrigées avec les fiches de cours disponibles avant chaque séance.",
    tag: "Prépa BEM 4AM",
  },
  {
    author: "Sofiane Belkacem",
    role: "Étudiant en Formation Continue (Python)",
    location: "Université Djillali Liabès",
    rating: 5,
    text: "Les séances TP au Labo Info et le paiement par échéancier en 3 tranches en Dinars m'ont permis de me former sérieusement sans pression financière.",
    tag: "Formation Continue",
  },
];

const STATS = [
  { value: "96.2%", label: "Taux de réussite aux examens", desc: "BEM, BAC & certifications" },
  { value: "+3.5 pts", label: "Progression moyenne", desc: "Dès le premier trimestre" },
  { value: "4.9 / 5", label: "Satisfaction des parents", desc: "Suivi transparent & régulier" },
  { value: "100% DA", label: "Tarification transparente", desc: "À la carte, packs & tranches" },
];

export default function Temoignages() {
  return (
    <section id="avis" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Retours d&apos;Expérience &amp; Résultats</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            La réussite de nos élèves au cœur de notre démarche
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Des familles et apprenants à Sidi Bel Abbès qui bénéficient d&apos;un suivi structuré et professionnel.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {STATS.map((s, idx) => (
            <div key={idx} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs text-center">
              <div className="text-3xl sm:text-4xl font-black text-blue-600 font-mono tracking-tight">{s.value}</div>
              <div className="text-xs font-bold text-slate-900 mt-2">{s.label}</div>
              <div className="text-[11px] text-slate-500 mt-1">{s.desc}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TEMOIGNAGES.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-md flex flex-col justify-between relative group hover:shadow-xl transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center text-amber-400 gap-1">
                    {[...Array(t.rating)].map((_, r) => (
                      <Star key={r} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
                    {t.tag}
                  </span>
                </div>
                <Quote className="w-6 h-6 text-blue-100 mb-2" />
                <p className="text-xs text-slate-600 leading-relaxed italic">&ldquo;{t.text}&rdquo;</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <div className="text-xs font-black text-slate-900">{t.author}</div>
                <div className="text-[11px] text-blue-600 font-semibold">{t.role}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{t.location}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
