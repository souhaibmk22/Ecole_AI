"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2, MapPin, Phone, MonitorCheck } from "lucide-react";

const FORMULES = [
  {
    id: "soutien-regulier",
    badge: "Suivi Annuel",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    title: "Soutien Régulier (À la carte)",
    subtitle: "Consolidation hebdomadaire",
    description: "Un suivi hebdomadaire conforme aux programmes du MEN pour consolider les acquis dès 2 800 DA/mois.",
    image: "/images/teen-studying.jpg",
    features: [
      "Petits groupes de niveau (10 à 20 élèves max)",
      "Méthodologie de travail & séries TD corrigées",
      "Bilan d'évolution mensuel transmis aux parents",
      "Classe inversée & supports disponibles en ligne",
    ],
    ctaText: "Choisir le soutien régulier",
  },
  {
    id: "stages-intensifs",
    badge: "Vacances (Dawarat)",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    title: "Stages Intensifs",
    subtitle: "Remise à niveau accélérée",
    description: "Des sessions ciblées (hiver, printemps, révisions) par chapitre difficile ou carnet de séances.",
    image: "/images/hero-online-group.jpg",
    features: [
      "Programme ciblé (Suites, Mécanique, Fonctions...)",
      "Fiches de synthèse & sujets types officiels",
      "Correction méthodologique individualisée",
      "Émulation positive en groupe restreint",
    ],
    ctaText: "Découvrir les stages vacances",
  },
  {
    id: "examens",
    badge: "Objectif Mention",
    badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200",
    title: "Packs Prépa BEM & BAC",
    subtitle: "4AM & 3AS Sciences / Maths",
    description: "Regroupements de matières à tarif préférentiel en DA pour réussir haut la main le BEM et le Baccalauréat.",
    image: "/images/hero-student-tablet.jpg",
    features: [
      "Annales corrigées BEM & BAC (2018–2026)",
      "Examens blancs mensuels notés selon barème MEN",
      "Gestion du temps et méthodologie d'épreuve",
      "Suivi des absences et progression en temps réel",
    ],
    ctaText: "Préparer BEM / BAC",
  },
  {
    id: "formation-continue",
    badge: "Initiale & Continue",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Formation Continue & Ateliers",
    subtitle: "Python, Langues & Perfectionnement",
    description: "Parcours pratiques en laboratoire informatique ou cours particuliers individualisés à la séance.",
    image: "/images/girl-tablet.jpg",
    features: [
      "TP sur machines (Labo Info Sidi Bel Abbès)",
      "Scolarité annuelle complète (Formation Initiale)",
      "Paiement comptant ou par échéancier (2 à 4 tranches)",
      "Disponible en présentiel ou en classe virtuelle",
    ],
    ctaText: "Voir les formations continues",
  },
];

export default function Concept() {
  return (
    <section id="offres" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Typologie des Formations (L7)</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Des formules flexibles, à l&apos;unité ou en package
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Formation initiale, formation continue ou soutien scolaire à la carte : chaque famille compose
            son parcours selon ses objectifs et son budget en Dinars (DA).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
          {FORMULES.map((f, i) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col justify-between group"
            >
              <div>
                <div className="relative h-44 w-full overflow-hidden bg-slate-200">
                  <Image
                    src={f.image}
                    alt={f.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border shadow-xs ${f.badgeColor}`}>
                      {f.badge}
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-black text-slate-900 leading-snug">{f.title}</h3>
                  <div className="text-xs font-bold text-blue-600 mt-0.5">{f.subtitle}</div>
                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{f.description}</p>
                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                    {f.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="p-6 pt-0">
                <a
                  href="#catalogue"
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-blue-600 text-slate-800 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>{f.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Qui sommes-nous */}
        <div id="qui-sommes-nous" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-4 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-8 flex flex-col justify-between shadow-xl">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold uppercase tracking-wider mb-4">
                Qui sommes-nous ?
              </span>
              <h3 className="text-2xl font-black leading-tight">
                L&apos;exigence académique au service des élèves algériens
              </h3>
              <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                Ecole_AI structure et professionnalise le centre de formation et de soutien scolaire grâce à un suivi rigoureux,
                une transparence tarifaire totale en Dinars (DA) et des outils inspirés du LMS de l&apos;ESI-SBA.
              </p>

              <div className="space-y-3 mt-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <span className="text-xs font-semibold text-slate-200">Conformité programmes officiels MEN</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <span className="text-xs font-semibold text-slate-200">Salles équipées &amp; Laboratoire informatique</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <span className="text-xs font-semibold text-slate-200">Bilan continu &amp; portail parents dédié</span>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-6 border-t border-white/10">
              <a href="#catalogue" className="inline-flex items-center gap-2 text-xs font-bold text-teal-300 hover:text-white transition-colors">
                <span>Découvrir nos programmes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-slate-100 relative min-h-[300px]">
            <Image
              src="/images/ecole-facade.jpg"
              alt="Façade du centre pédagogique Ecole_AI"
              fill
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-xs uppercase font-bold text-teal-300 tracking-wider">Établissement &amp; Accueil</div>
              <div className="text-lg font-black mt-0.5">Campus Sidi Bel Abbès</div>
              <div className="text-xs text-slate-300 mt-1">Salles Ibn Khaldoun, Al-Khwarizmi &amp; Labo Info</div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-7 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Nos Centres &amp; Modalités</span>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60">
                  <div className="text-xs font-bold text-slate-900">Centre Pédagogique Sidi Bel Abbès</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Boulevard de la Macta, 22000 Sidi Bel Abbès</div>
                  <div className="text-[11px] font-semibold text-blue-600 mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>+213 48 54 12 30</span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60">
                  <div className="text-xs font-bold text-slate-900">Annexe Gambetta (Pôle Sciences)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Cité Gambetta, Sidi Bel Abbès</div>
                  <div className="text-[11px] font-semibold text-blue-600 mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>0550 10 20 30</span>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-teal-50 rounded-2xl p-4 border border-teal-200/60">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                    <MonitorCheck className="w-4 h-4 text-teal-600" />
                    <span>Mode Hybride &amp; E-Learning</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Suivi en présentiel, classes virtuelles Jitsi, supports PDF/vidéo pré-séance et application mobile Flutter.
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200">
              <a
                href="#contact"
                className="w-full py-2.5 rounded-xl bg-slate-900 text-center text-xs font-bold text-white hover:bg-slate-800 transition-colors block"
              >
                Prendre rendez-vous au secrétariat
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
