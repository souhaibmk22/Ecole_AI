"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  Building2,
  MapPin,
  Phone,
  Sparkles,
  ArrowRight,
  MonitorCheck,
  Award,
  Users2,
  BookOpen,
} from "lucide-react";

export default function QuiSommesNous() {
  return (
    <section id="qui-sommes-nous" className="py-20 md:py-28 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Notre Identité &amp; Pédagogie</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Qui sommes-nous ?
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            <strong className="text-slate-900 font-bold">École SoutienPlus</strong> est une institution dédiée
            à l&apos;accompagnement scolaire personnalisé. Notre vocation : redonner confiance, transmettre des
            méthodes solides et garantir des résultats durables pour chaque élève.
          </p>
        </div>

        {/* Grille Contenu : Présentation + Façade + Centres */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Carte Gauche : Mission & Valeurs */}
          <div className="lg:col-span-4 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-8 flex flex-col justify-between shadow-xl">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-teal-300 text-xs font-bold uppercase tracking-wider mb-6">
                <Award className="w-3.5 h-3.5" />
                <span>Excellence &amp; Bienveillance</span>
              </div>
              <h3 className="text-2xl font-black mb-4 leading-tight">
                L&apos;alliance de la méthode et de la rigueur
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Nous combinons le savoir-faire de professeurs chevronnés et les innovations de notre
                plateforme interactive pour offrir à vos enfants l&apos;encadrement qu&apos;ils méritent.
              </p>

              <div className="space-y-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">
                    ✓
                  </div>
                  <span className="text-xs font-semibold text-slate-200">En petits groupes ou cours individuels</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">
                    ✓
                  </div>
                  <span className="text-xs font-semibold text-slate-200">Professeurs sélectionnés et formés</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">
                    ✓
                  </div>
                  <span className="text-xs font-semibold text-slate-200">Bilan d&apos;évaluation et suivi parent continu</span>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-6 border-t border-white/10">
              <a
                href="#offres"
                className="inline-flex items-center gap-2 text-xs font-bold text-teal-300 hover:text-white transition-colors"
              >
                <span>Découvrir nos programmes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Carte Centre : Photo de l'École / Façade */}
          <div className="lg:col-span-4 rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-slate-100 relative min-h-[300px] lg:min-h-auto">
            <Image
              src="/images/ecole-facade.jpg"
              alt="Façade de l'établissement École SoutienPlus"
              fill
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-xs uppercase font-bold text-teal-300 tracking-wider">Établissement &amp; Accueil</div>
              <div className="text-lg font-black mt-0.5">Campus École SoutienPlus</div>
              <div className="text-xs text-slate-300 mt-1">Espaces d&apos;études calmes, connectés et lumineux</div>
            </div>
          </div>

          {/* Carte Droite : Nos Centres & Format En Ligne */}
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200/80 rounded-3xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Nos Centres &amp; Modalités</span>
              </div>

              <div className="space-y-4">
                {/* Centre 1 */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/60 shadow-xs">
                  <div className="text-xs font-bold text-slate-900">Centre Paris Ville (Siège)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">12, rue des Écoles, 75005 Paris</div>
                  <div className="text-[11px] font-semibold text-blue-600 mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>01 42 30 55 10</span>
                  </div>
                </div>

                {/* Centre 2 */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/60 shadow-xs">
                  <div className="text-xs font-bold text-slate-900">Centre Ouest (Boulogne)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">18, avenue Victor Hugo, 92100 Boulogne</div>
                  <div className="text-[11px] font-semibold text-blue-600 mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>01 46 05 77 20</span>
                  </div>
                </div>

                {/* Centre 3 - En ligne */}
                <div className="bg-gradient-to-r from-blue-50 to-teal-50 rounded-2xl p-4 border border-teal-200/60 shadow-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                    <MonitorCheck className="w-4 h-4 text-teal-600" />
                    <span>Plateforme 100% En Ligne</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Disponible partout en France et à l&apos;étranger avec replay et tableau de bord live.
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200">
              <a
                href="#contact"
                className="w-full py-2.5 rounded-xl bg-white border border-slate-300 text-center text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors block"
              >
                Prendre rendez-vous en centre
              </a>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
