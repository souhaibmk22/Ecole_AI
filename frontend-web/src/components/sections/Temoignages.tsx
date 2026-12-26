"use client";

import { motion } from "framer-motion";
import { Star, Quote, Sparkles, CheckCircle2 } from "lucide-react";
import Image from "next/image";

const TEMOIGNAGES = [
  {
    author: "Sophie M.",
    role: "Mère de Lucas (Élève en 4ème)",
    location: "Paris (75)",
    rating: 5,
    text: "Lucas avait décroché en mathématiques au 1er trimestre avec un 8/20. Grâce à sa professeure Claire sur École SoutienPlus, il a repris confiance dès les premières semaines. Il a terminé l'année avec 15.5/20 et surtout l'envie d'apprendre !",
    tag: "Mathématiques • +7.5 pts",
  },
  {
    author: "Marc D.",
    role: "Père d'Emma (Terminale Générale)",
    location: "Boulogne-Billancourt (92)",
    rating: 5,
    text: "La formule de préparation au Bac a été un véritable accélérateur. Des simulations orales exigeantes pour le Grand Oral et un accompagnement précieux pour Parcoursup. Emma a obtenu sa mention Très Bien et son vœu n°1.",
    tag: "Objectif Bac • Mention TB",
  },
  {
    author: "Yasmine K.",
    role: "Élève en classe de 3ème",
    location: "Montreuil (93)",
    rating: 5,
    text: "Ce que j'adore, c'est qu'on est en tout petits groupes et que les profs prennent vraiment le temps d'expliquer avec des schémas. Et si je bloque le soir sur un devoir, je peux poser ma question sur l'app. C'est rassurant !",
    tag: "Brevet des Collèges",
  },
];

const STATS = [
  { value: "98.4%", label: "Taux de réussite aux examens", desc: "Brevet, Bac et concours post-bac" },
  { value: "+3.4 pts", label: "Gain moyen de points", desc: "Constaté dès le premier trimestre" },
  { value: "4.9 / 5", label: "Satisfaction des familles", desc: "Sur plus de 2 500 élèves suivis" },
  { value: "150+", label: "Enseignants certifiés", desc: "Sélectionnés et formés à notre méthode" },
];

export default function Temoignages() {
  return (
    <section id="avis" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Retours d&apos;Expérience &amp; Résultats</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            La réussite de nos élèves est notre plus belle fierté
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Découvrez les témoignages authentiques de parents et d&apos;élèves qui ont franchi un cap
            grâce à l&apos;encadrement d&apos;École SoutienPlus.
          </p>
        </div>

        {/* Chiffres Clés en Bandeau */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {STATS.map((s, idx) => (
            <div
              key={idx}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs text-center"
            >
              <div className="text-3xl sm:text-4xl font-black text-blue-600 font-mono tracking-tight">
                {s.value}
              </div>
              <div className="text-xs font-bold text-slate-900 mt-2">
                {s.label}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {s.desc}
              </div>
            </div>
          ))}
        </div>

        {/* 3 Cartes Témoignages */}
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

                <Quote className="w-8 h-8 text-blue-100 mb-3" />
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                  &ldquo;{t.text}&rdquo;
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-teal-500 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
                  {t.author.charAt(0)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{t.author}</div>
                  <div className="text-[11px] text-slate-500">{t.role}</div>
                  <div className="text-[10px] text-slate-400">{t.location}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

