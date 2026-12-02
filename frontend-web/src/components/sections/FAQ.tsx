"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { HelpCircle, ChevronDown, Sparkles } from "lucide-react";

const FAQS = [
  {
    q: "À quels niveaux scolaires s'adresse Ecole_AI ?",
    a: "Nous accompagnons les élèves du Primaire (5AP), du Moyen / CEM (1AM à 4AM BEM), du Lycée (1AS à 3AS BAC toutes filières scientifiques) ainsi que les adultes en Formation Continue (Python, IA, Langues). Tous les contenus suivent les programmes officiels algériens (MEN).",
  },
  {
    q: "Comment se déroulent les cours (en centre à Sidi Bel Abbès vs en ligne) ?",
    a: "Vous avez le choix ! Nous accueillons les élèves dans nos centres à Sidi Bel Abbès (Boulevard de la Macta et Cité Gambetta) ou en classe virtuelle interactive HD. Les ressources pré-séance (classe inversée) sont disponibles à l'avance.",
  },
  {
    q: "Comment sont tarifiés les cours et quels sont les modes de paiement ?",
    a: "Tous nos tarifs sont transparents et libellés en Dinars Algériens (DA), à l'unité (ex. 3 500 DA/mois) ou en packages combinés (ex. Pack BAC 3 matières à 9 500 DA/mois). Vous pouvez régler comptant ou par échéancier (2, 3 ou 4 tranches) au guichet ou par carte.",
  },
  {
    q: "Comment fonctionne l'accès aux classes après l'inscription ?",
    a: "Votre inscription suit deux étapes : l'inscription pédagogique (panier validé) puis l'inscription administrative (dossier et paiement). Dès validation par notre secrétariat selon la matrice des 4 statuts d'autorisation, l'accès aux groupes et devoirs est immédiatement débloqué.",
  },
  {
    q: "Comment les parents suivent-ils la progression et l'état financier ?",
    a: "Chaque parent dispose d'un compte relié à son enfant pour consulter son assiduité, ses devoirs, ses résultats et ses échéanciers de paiement en DA. Le parent décide également si l'élève peut consulter ou non l'état financier.",
  },
  {
    q: "Y a-t-il un engagement obligatoire sur l'année entière ?",
    a: "Non, notre modèle à la carte permet de choisir entre un abonnement annuel (Formation Initiale), un suivi mensuel ou trimestriel (-10%), des carnets de séances ou des stages intensifs pendant les vacances scolaires.",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <section id="faq" className="py-20 md:py-28 bg-white relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            <span>Foire Aux Questions</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Questions fréquentes
          </h2>
          <p className="text-base text-slate-600 mt-3 font-normal leading-relaxed">
            Tout ce que vous devez savoir sur le fonctionnement, les tarifs en Dinars (DA) et l&apos;encadrement d&apos;Ecole_AI.
          </p>
        </div>

        {/* Accordéon FAQ */}
        <div className="space-y-4">
          {FAQS.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? "bg-slate-50/80 border-blue-300 shadow-sm"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-slate-900">
                    {faq.q}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen ? "bg-blue-600 text-white rotate-180" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/60">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Footer Contact Prompt */}
        <div className="mt-12 text-center p-6 bg-slate-50 rounded-2xl border border-slate-200">
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Vous avez une question spécifique concernant la situation scolaire de votre enfant ?
          </p>
          <a
            href="#contact"
            className="inline-block mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 underline underline-offset-4"
          >
            Contactez directement notre équipe pédagogique →
          </a>
        </div>

      </div>
    </section>
  );
}
