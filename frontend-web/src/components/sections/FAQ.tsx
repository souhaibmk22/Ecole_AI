"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { HelpCircle, ChevronDown, Sparkles } from "lucide-react";

const FAQS = [
  {
    q: "À quels niveaux scolaires s'adresse École SoutienPlus ?",
    a: "Nous accompagnons les élèves du primaire (dès le CE1) jusqu'au lycée (Seconde, Première, Terminale) ainsi que les étudiants du supérieur (Prépa, Licence). Chaque niveau bénéficie d'un programme adapté aux exigences du programme officiel de l'Éducation Nationale.",
  },
  {
    q: "Comment se déroulent les cours (en centre vs en ligne) ?",
    a: "Vous avez le choix ! Nous accueillons vos enfants dans nos centres d'études parisiens et franciliens (Boulogne, Montreuil, Paris 5ème), ou en ligne en direct HD sur notre plateforme interactive. Les séances durent entre 1h30 et 2h avec un suivi méthodique.",
  },
  {
    q: "Comment sont recrutés et formés vos professeurs ?",
    a: "Nos enseignants sont diplômés des meilleures universités et grandes écoles, et possèdent une solide expérience pédagogique. Ils sont rigoureusement sélectionnés sur tests disciplinaires et formés à notre méthodologie d'écoute et de bienveillance.",
  },
  {
    q: "En quoi consiste le bilan pédagogique gratuit ?",
    a: "Avant toute inscription, nous réalisons un bilan personnalisé de 30 minutes sans engagement. Ce diagnostic permet d'identifier les forces, les points de blocage et de définir la formule sur mesure la plus efficace pour progresser.",
  },
  {
    q: "Comment les parents suivent-ils la progression de leur enfant ?",
    a: "Chaque famille dispose d'un espace parent sécurisé sur notre plateforme. Vous y retrouvez l'assiduité, les notes obtenues, les devoirs corrigés ainsi que des comptes-rendus réguliers rédigés par les professeurs.",
  },
  {
    q: "Y a-t-il un engagement sur l'année entière ?",
    a: "Nos formules sont flexibles. Vous pouvez choisir un engagement trimestriel, annuel (avec tarifs préférentiels) ou des stages ponctuels pendant les vacances sans aucun engagement ultérieur.",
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
            Tout ce que vous devez savoir sur le fonctionnement, les tarifs et l&apos;encadrement d&apos;École SoutienPlus.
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
