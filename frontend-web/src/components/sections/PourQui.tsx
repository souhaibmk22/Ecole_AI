"use client";

import { motion } from "framer-motion";
import { GraduationCap, BookOpen, Award, Briefcase, Sparkles } from "lucide-react";

const CYCLES = [
  {
    code: "1AP – 5AP",
    title: "Cycle Primaire",
    subtitle: "Fondamentaux & Examen 5e",
    description: "Consolidation de la lecture, expression arabe/française, calcul mental et préparation sereine au passage au CEM.",
    icon: BookOpen,
    color: "bg-blue-50 text-blue-600 border-blue-200",
  },
  {
    code: "1AM – 4AM",
    title: "Collège / Moyen (BEM)",
    subtitle: "Préparation au BEM",
    description: "Méthodologie rigoureuse en Mathématiques, Physique et Langues avec entraînement intensif sur sujets types BEM.",
    icon: GraduationCap,
    color: "bg-teal-50 text-teal-600 border-teal-200",
  },
  {
    code: "1AS – 3AS",
    title: "Lycée (BAC)",
    subtitle: "Sciences Exp., Maths & Tech",
    description: "Maîtrise des chapitres clés, séries TD approfondies, examens blancs mensuels et stages intensifs pour la mention.",
    icon: Award,
    color: "bg-indigo-50 text-indigo-600 border-indigo-200",
  },
  {
    code: "ADULTE",
    title: "Formation Continue",
    subtitle: "Informatique, IA & Langues",
    description: "Ateliers pratiques en laboratoire (Python, développement Web, bases de l'IA) et perfectionnement professionnel.",
    icon: Briefcase,
    color: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
];

export default function PourQui() {
  return (
    <section id="cycles" className="py-16 md:py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Référentiel Pédagogique Algérien (E05 &amp; E24)</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Un accompagnement adapté à chaque palier
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            Du primaire jusqu&apos;à la formation continue, chaque apprenant suit un programme aligné sur les exigences nationales.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CYCLES.map((c, idx) => (
            <motion.div
              key={c.code}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="rounded-3xl border border-slate-200/80 bg-slate-50/70 p-6 hover:bg-white hover:shadow-xl transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${c.color}`}>
                  <c.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-black font-mono text-slate-700 bg-white px-2.5 py-1 rounded-full border border-slate-200">
                  {c.code}
                </span>
              </div>
              <h3 className="text-lg font-black text-slate-900">{c.title}</h3>
              <div className="text-xs font-bold text-blue-600 mt-0.5">{c.subtitle}</div>
              <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{c.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
