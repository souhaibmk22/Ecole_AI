"use client";

import { motion } from "framer-motion";
import {
  Video,
  FileCheck2,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Play,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const ETAPES_METHODE = [
  {
    step: "01",
    icon: Video,
    title: "Séances Interactives en Direct",
    subtitle: "Cours filmés en HD & replays illimités",
    description: "Des cours dynamiques animés par des enseignants chevronnés avec tableau blanc collaboratif, prise de parole et replays disponibles pour réviser à tout moment.",
    badge: "Direct & Replay",
  },
  {
    step: "02",
    icon: FileCheck2,
    title: "Devoirs & Corrections Personnalisées",
    subtitle: "Feedbacks précis sur chaque exercice",
    description: "Les élèves déposent leurs travaux directement sur la plateforme. Chaque devoir est corrigé avec des conseils méthodologiques pour progresser pas à pas.",
    badge: "Méthode",
  },
  {
    step: "03",
    icon: MessageSquare,
    title: "Échanges Continus & Assistance 7j/7",
    subtitle: "Ne plus jamais rester bloqué",
    description: "Un salon de questions permet aux apprenants d'interroger leur enseignant sur un exercice entre deux cours. Zéro frustration, un déclic immédiat.",
    badge: "Accompagnement",
  },
  {
    step: "04",
    icon: ShieldCheck,
    title: "Espace Parents & Bilans Réguliers",
    subtitle: "Transparence totale pour les familles",
    description: "Les parents suivent en temps réel l'assiduité, les notes obtenues, les progrès réalisés et reçoivent des bilans pédagogiques détaillés chaque trimestre.",
    badge: "Suivi Famille",
  },
];

export default function MethodePlateforme() {
  return (
    <section id="plateforme" className="py-20 md:py-28 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Pédagogie &amp; Technologie</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            La méthode École SoutienPlus
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Un écosystème pédagogique complet qui associe la chaleur humaine d&apos;enseignants investis
            à la puissance d&apos;une plateforme interactive moderne.
          </p>
        </div>

        {/* 4 Piliers en grille */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ETAPES_METHODE.map((etape, i) => (
            <motion.div
              key={etape.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-slate-50 border border-slate-200/80 rounded-3xl p-7 flex flex-col justify-between hover:bg-white hover:shadow-xl hover:border-blue-200 transition-all group"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20 group-hover:scale-110 transition-transform">
                    <etape.icon className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-black text-slate-300 font-mono">
                    {etape.step}
                  </span>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200/60 inline-block mb-2">
                  {etape.badge}
                </span>

                <h3 className="text-base font-black text-slate-900 leading-snug">
                  {etape.title}
                </h3>
                <div className="text-xs font-semibold text-blue-600 mt-0.5">
                  {etape.subtitle}
                </div>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  {etape.description}
                </p>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-200/60 flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                <span>En savoir plus</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Aperçu Visuel de la Plateforme */}
        <div className="mt-16 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden border border-slate-800">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Plateforme Interactive Dédiée</span>
              </span>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                Une interface fluide et intuitive conçue pour les élèves et les familles
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Fini le casse-tête de multiples liens ou outils dispersés : devoirs, emplois du temps,
                visio en direct, replays et notes sont réunis dans un espace sécurisé unique.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link
                  href="/login"
                  className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2"
                >
                  <span>Tester la plateforme démo</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#contact"
                  className="text-xs font-bold text-slate-300 hover:text-white transition-colors"
                >
                  Demander une démonstration guidée →
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-800 aspect-[16/10]">
                <Image
                  src="/images/online-class-group.jpg"
                  alt="Session de soutien scolaire interactive École SoutienPlus"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-blue-950/30 backdrop-blur-[1px]" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-white/90 text-blue-600 flex items-center justify-center shadow-xl hover:scale-110 transition-transform cursor-pointer">
                    <Play className="w-6 h-6 fill-blue-600 translate-x-0.5" />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
