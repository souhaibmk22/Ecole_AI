"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  Users,
  TrendingUp,
  ShieldCheck,
  Play,
  Sparkles,
  Star,
  CheckCircle2,
} from "lucide-react";

export default function Hero() {
  return (
    <section id="hero" className="relative pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden bg-gradient-to-b from-blue-50/60 via-white to-white">
      {/* Subtle background glow orbs */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-gradient-to-r from-blue-200/30 via-teal-100/40 to-blue-100/30 blur-[120px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Colonne Gauche : Titre, Pitch & Actions */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Badge d'introduction */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-bold tracking-wide shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
              <span>Soutien scolaire d&apos;excellence &amp; réussite</span>
            </motion.div>

            {/* Titre Principal percutant */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.15]"
            >
              Un accompagnement{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-blue-700 to-teal-600">
                sur mesure
              </span>{" "}
              pour la réussite de chaque élève
            </motion.h1>

            {/* Sous-titre */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-2xl mx-auto lg:mx-0"
            >
              Soutien scolaire régulier, remise à niveau accélérée, préparation aux examens
              et cours particuliers sur mesure, du primaire jusqu&apos;au supérieur.
            </motion.p>

            {/* Boutons d'Action (Double CTA) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2"
            >
              <a
                href="#offres"
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Découvrir nos offres</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#contact"
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold border-2 border-slate-200 hover:border-blue-300 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Demander un bilan gratuit</span>
              </a>
            </motion.div>

            {/* 4 Piliers de Confiance (Icon Strip) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-200/70"
            >
              <div className="flex items-start gap-2.5 text-left">
                <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/60 flex items-center justify-center text-blue-600 shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Tous niveaux</h4>
                  <p className="text-[11px] text-slate-500">Du primaire au supérieur</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-left">
                <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200/60 flex items-center justify-center text-teal-600 shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Enseignants certifiés</h4>
                  <p className="text-[11px] text-slate-500">Pédagogues bienveillants</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-left">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Suivi personnalisé</h4>
                  <p className="text-[11px] text-slate-500">Bilans réguliers &amp; notes</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-left">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Résultats concrets</h4>
                  <p className="text-[11px] text-slate-500">Progression mesurable</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Colonne Droite : Visuel Principal + Badges Flottants */}
          <div className="lg:col-span-5 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative mx-auto max-w-md lg:max-w-none"
            >
              {/* Cadre Principal de la photo */}
              <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-blue-900/10 border-4 border-white bg-slate-100 aspect-[4/3] sm:aspect-[16/11]">
                <Image
                  src="/images/hero-student-main.jpg"
                  alt="Élève épanouie en cours de soutien chez École SoutienPlus"
                  fill
                  priority
                  className="object-cover object-top hover:scale-102 transition-transform duration-700"
                />

                {/* Gradient discret en bas de la photo */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />

                {/* Badge vidéo cliquable dans la photo */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md rounded-2xl p-3 flex items-center justify-between border border-white/60 shadow-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30">
                      <Play className="w-4 h-4 fill-white translate-x-0.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Découvrez l&apos;école en vidéo</div>
                      <div className="text-[10px] text-slate-500 font-medium">Présentation pédagogique (2 min 30)</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                    Voir
                  </span>
                </div>
              </div>

              {/* Badge Flottant Haut Droite : Taux de Réussite */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="absolute -top-4 -right-4 bg-white rounded-2xl p-3 shadow-xl border border-slate-100 flex items-center gap-2.5 hidden sm:flex"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                  🎯
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">98.4% de réussite</div>
                  <div className="text-[10px] text-slate-500 font-medium">Brevet, Bac &amp; Concours</div>
                </div>
              </motion.div>

              {/* Badge Flottant Bas Gauche : Note Avis Parents */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="absolute -bottom-6 -left-4 bg-white rounded-2xl p-3 shadow-xl border border-slate-100 flex items-center gap-3 hidden sm:flex"
              >
                <div className="flex items-center text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">4.9 / 5 • Avis Vérifiés</div>
                  <div className="text-[10px] text-slate-500">+2 500 familles accompagnées</div>
                </div>
              </motion.div>
            </motion.div>
          </div>

        </div>
      </div>
    </section>
  );
}
