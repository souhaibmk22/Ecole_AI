"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookCheck, ClipboardList, CreditCard, Play, ShieldCheck, Sparkles } from "lucide-react";

const ETAPES = [
  {
    step: "01",
    badge: "Inscription Pédagogique",
    title: "Choix à la carte & Panier",
    subtitle: "Unités, Packages & Abonnements",
    description: "Sélectionnez les matières ou packs adaptés au niveau algérien (4AM, 3AS BAC...) et visualisez le tarif exact en Dinars (DA).",
    icon: ClipboardList,
  },
  {
    step: "02",
    badge: "Inscription Administrative",
    title: "Dossier & Échéancier DA",
    subtitle: "Comptant ou 2, 3, 4 tranches",
    description: "Renseignez les coordonnées d'urgence, choisissez le paiement au guichet ou par virement, et suivez la validation administrative.",
    icon: CreditCard,
  },
  {
    step: "03",
    badge: "Contrôle d'Accès F02.6",
    title: "Matrice des 4 Statuts",
    subtitle: "Sécurité & Régularité",
    description: "Dès validation par l'administration (ou dérogation), l'apprenant accède à ses groupes, emplois du temps et ressources de classe inversée.",
    icon: ShieldCheck,
  },
  {
    step: "04",
    badge: "Suivi & Réussite",
    title: "Web & Mobile en Parallèle",
    subtitle: "Apprenants, Parents & Profs",
    description: "Supports pré-séance, devoirs, notes, présences et bilans réguliers synchronisés sur le portail Web et l'app mobile Flutter.",
    icon: BookCheck,
  },
];

export default function Timeline() {
  return (
    <section id="plateforme" className="py-20 md:py-28 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Méthode &amp; Flux d&apos;Inscription (L8)</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Un parcours structuré en 4 étapes claires
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            De la sélection à la carte jusqu&apos;à l&apos;accès validé aux cours, tout est tracé et transparent.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ETAPES.map((etape, i) => (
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
                  <span className="text-2xl font-black text-slate-300 font-mono">{etape.step}</span>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200/60 inline-block mb-2">
                  {etape.badge}
                </span>

                <h3 className="text-base font-black text-slate-900 leading-snug">{etape.title}</h3>
                <div className="text-xs font-semibold text-blue-600 mt-0.5">{etape.subtitle}</div>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">{etape.description}</p>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-200/60 flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                <Link href="/etudiant">Voir le portail</Link>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden border border-slate-800">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Architecture Microservices &amp; Temps Réel</span>
              </span>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                Une interface fluide pensée pour les élèves, parents et administrateurs
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Testez dès maintenant l&apos;Espace Élève (contrôle d&apos;accès F02.6) et la Console Caisse &amp; Administration
                connectés aux microservices NestJS et PostgreSQL.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link
                  href="/etudiant"
                  className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2"
                >
                  <span>Ouvrir l&apos;Espace Élève</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/admin"
                  className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-all"
                >
                  Console Caisse &amp; Admin →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-800 aspect-[16/10]">
                <Image
                  src="/images/online-class-group.jpg"
                  alt="Session de soutien scolaire interactive Ecole_AI"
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
