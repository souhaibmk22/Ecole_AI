"use client";

import { motion } from "framer-motion";
import { ArrowUp, Phone, Mail, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const formulesLinks = [
  { label: "Soutien régulier hebdomadaire", href: "#offres" },
  { label: "Stages intensifs de vacances", href: "#offres" },
  { label: "Préparation Brevet & Baccalauréat", href: "#offres" },
  { label: "Cours particuliers 1-à-1", href: "#offres" },
];

const ecoleLinks = [
  { label: "Qui sommes-nous ?", href: "#qui-sommes-nous" },
  { label: "Notre méthode pédagogique", href: "#plateforme" },
  { label: "Nos centres d'accueil", href: "#qui-sommes-nous" },
  { label: "Avis & Témoignages", href: "#avis" },
];

const plateformeLinks = [
  { label: "Espace Élève", href: "/login" },
  { label: "Espace Professeur", href: "/login" },
  { label: "Espace Parent", href: "/login" },
  { label: "Direction & Administration", href: "/login" },
];

export default function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="bg-slate-900 text-white relative overflow-hidden border-t border-slate-800">
      {/* Top accent line in Teal/Royal Blue */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-teal-500 to-blue-600" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 items-start">
          
          {/* Logo & About */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl p-3 inline-block shadow-md">
              <Image
                src="/logo.png"
                alt="École SoutienPlus"
                width={180}
                height={55}
                className="h-9 w-auto object-contain"
              />
            </div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Établissement d&apos;excellence dédié au soutien scolaire, à la remise à niveau et
              à la préparation aux examens, du primaire au supérieur.
            </p>
            <div className="text-xs text-slate-300 space-y-1.5 pt-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>12, rue des Écoles, 75005 Paris</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>01 42 30 55 10 (Accueil 9h – 19h30)</span>
              </div>
            </div>
          </div>

          {/* Col 1 : Formules */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-teal-400 mb-4">
              Nos Formules
            </h4>
            <ul className="space-y-2 text-xs">
              {formulesLinks.map((l, i) => (
                <li key={i}>
                  <a href={l.href} className="text-slate-400 hover:text-white transition-colors">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2 : L'École */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-teal-400 mb-4">
              L&apos;École
            </h4>
            <ul className="space-y-2 text-xs">
              {ecoleLinks.map((l, i) => (
                <li key={i}>
                  <a href={l.href} className="text-slate-400 hover:text-white transition-colors">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3 : Espace Plateforme */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-4">
              Plateforme
            </h4>
            <ul className="space-y-2 text-xs">
              {plateformeLinks.map((l, i) => (
                <li key={i}>
                  <Link href={l.href} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-14 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} École SoutienPlus. Tous droits réservés.
          </div>
          <div className="flex items-center gap-6 text-[11px]">
            <a href="#" className="hover:text-slate-300 transition-colors">Mentions Légales</a>
            <a href="#" className="hover:text-slate-300 transition-colors">Politique de Confidentialité</a>
            <a href="#" className="hover:text-slate-300 transition-colors">CGV</a>
            <button
              onClick={scrollToTop}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              aria-label="Retour en haut"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
