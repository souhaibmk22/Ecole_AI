"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  BookOpen,
  Calendar,
  GraduationCap,
  UserCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Clock,
  Users,
} from "lucide-react";

const FORMULES = [
  {
    id: "soutien-regulier",
    badge: "Suivi Annuel",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    title: "Soutien Régulier",
    subtitle: "Consolidation hebdomadaire",
    description: "Un suivi régulier toute l'année pour consolider les acquis, combler les lacunes et gagner en autonomie.",
    image: "/images/teen-studying.jpg",
    features: [
      "Petits groupes de 4 à 6 élèves ou binôme",
      "Méthodologie de travail & aide aux devoirs",
      "Bilan d'évolution mensuel transmis aux parents",
      "Accès aux replays des séances 24/7",
    ],
    ctaText: "Choisir le soutien régulier",
  },
  {
    id: "stages-intensifs",
    badge: "Vacances Scolaires",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    title: "Stages Intensifs",
    subtitle: "Remise à niveau rapide",
    description: "Des modules de 10h à 20h pendant les congés (Toussaint, Hiver, Printemps) pour booster les résultats.",
    image: "/images/hero-online-group.jpg",
    features: [
      "Programme ciblé par notion difficile",
      "Fiches de synthèse & astuces d'examen",
      "Exercices d'application approfondis",
      "Émulation positive et motivation renforcée",
    ],
    ctaText: "Découvrir les stages vacances",
  },
  {
    id: "examens",
    badge: "Objectif Mention",
    badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200",
    title: "Préparation Examens",
    subtitle: "Brevet, Bac & Concours",
    description: "Entraînement complet aux épreuves écrites et orales pour décrocher la mention ou réussir son entrée en prépa.",
    image: "/images/hero-student-tablet.jpg",
    features: [
      "Annales corrigées et barèmes officiels",
      "Préparation spécifique au Grand Oral",
      "Gestion du temps et du stress en examen",
      "Examens blancs corrigés avec notation détaillée",
    ],
    ctaText: "Préparer un examen",
  },
  {
    id: "particuliers",
    badge: "100% Individualisé",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Cours Particuliers",
    subtitle: "En tête-à-tête avec un expert",
    description: "Un enseignant dédié exclusivement à votre enfant, à son rythme, pour un déblocage rapide et ciblé.",
    image: "/images/girl-tablet.jpg",
    features: [
      "Tuteur sélectionné selon le profil de l'élève",
      "Horaires et fréquences entièrement flexibles",
      "Focus sur les points de blocage précis",
      "Disponibilité en centre ou en visioconférence HD",
    ],
    ctaText: "Demander un cours particulier",
  },
];

export default function NosOffres() {
  return (
    <section id="offres" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Formules Adaptées à Chaque Besoin</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Nos offres de soutien scolaire
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Découvrez nos programmes conçus par des pédagogues pour accompagner votre enfant
            vers l&apos;autonomie et l&apos;excellence académique.
          </p>
        </div>

        {/* Grille 4 Formules */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FORMULES.map((f, i) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Photo de tête de carte */}
                <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                  <Image
                    src={f.image}
                    alt={f.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-xs ${f.badgeColor}`}>
                      {f.badge}
                    </span>
                  </div>
                </div>

                {/* Contenu */}
                <div className="p-6">
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">
                    {f.title}
                  </h3>
                  <div className="text-xs font-semibold text-blue-600 mt-0.5">
                    {f.subtitle}
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                    {f.description}
                  </p>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
                    {f.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bouton d'action bas */}
              <div className="p-6 pt-0">
                <a
                  href="#contact"
                  className="w-full py-3 rounded-2xl bg-slate-50 hover:bg-blue-600 text-slate-800 hover:text-white border border-slate-200 hover:border-blue-600 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <span>{f.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bannière Bilan Pédagogique Offert */}
        <div className="mt-14 bg-gradient-to-r from-blue-900 via-blue-950 to-slate-900 rounded-3xl p-8 sm:p-10 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-blue-500/20">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Diagnostic Sans Engagement</span>
            </div>
            <h3 className="text-2xl font-black">
              Vous hésitez sur la formule adaptée à votre enfant ?
            </h3>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Nos conseillers pédagogiques réalisent un bilan personnalisé gratuit de 30 minutes
              pour évaluer le niveau et définir le plan d&apos;action idéal.
            </p>
          </div>

          <div className="shrink-0">
            <a
              href="#contact"
              className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition-all inline-flex items-center gap-2"
            >
              <span>Demander un bilan gratuit</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
