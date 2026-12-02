"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUp, MapPin, Phone } from "lucide-react";

const formulesLinks = [
  { label: "Soutien scolaire régulier", href: "#offres" },
  { label: "Stages intensifs vacances (Dawarat)", href: "#offres" },
  { label: "Préparation BEM & BAC", href: "#catalogue" },
  { label: "Formation Continue (Python / IA)", href: "#catalogue" },
];

const ecoleLinks = [
  { label: "Accueil", href: "#hero" },
  { label: "Catalogue en Dinars (DA)", href: "#catalogue" },
  { label: "Qui sommes-nous ?", href: "#qui-sommes-nous" },
  { label: "Avis & Résultats", href: "#avis" },
];

const plateformeLinks = [
  { label: "Espace Élève (Matrice 4 statuts)", href: "/etudiant" },
  { label: "Administration & Caisse DA", href: "/admin" },
  { label: "API Swagger Microservices", href: "http://localhost:4000/api/docs" },
];

export default function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="bg-slate-900 text-white relative overflow-hidden border-t border-slate-800">
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-teal-500 to-blue-600" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 items-start">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl p-3 inline-block shadow-md">
              <Image
                src="/logo.png"
                alt="Ecole_AI"
                width={180}
                height={55}
                className="h-9 w-auto object-contain"
              />
            </div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Plateforme intelligente de gestion scolaire et de soutien à la carte en Algérie :
              programmes officiels du MEN (Primaire, CEM, Lycée) et tarification transparente en Dinars Algériens (DA).
            </p>
            <div className="text-xs text-slate-300 space-y-1.5 pt-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Boulevard de la Macta, Sidi Bel Abbès (22000), Algérie</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>+213 (0)48 54 12 30 / 0550 10 20 30</span>
              </div>
            </div>
          </div>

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

        <div className="mt-14 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} Ecole_AI — PFE Master 2 SIW (ESI-SBA &amp; Université de Montpellier). Tous droits réservés.
          </div>
          <div className="flex items-center gap-6 text-[11px]">
            <span>Conformité Décret n° 26-310 (MEN)</span>
            <button
              onClick={scrollToTop}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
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
