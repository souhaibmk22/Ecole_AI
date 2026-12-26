"use client";

import { motion, useScroll, useMotionValueEvent, AnimatePresence } from "framer-motion";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, ArrowRight, User, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { label: "Accueil", href: "#hero" },
  { label: "Nos Formules", href: "#offres" },
  { label: "Catalogue des cours", href: "#catalogue" },
  { label: "Qui sommes-nous ?", href: "#qui-sommes-nous" },
  { label: "Méthode", href: "#plateforme" },
  { label: "Avis", href: "#avis" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const { scrollY } = useScroll();
  const { itemCount, openCart } = useCart();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (latest > previous && latest > 150) {
      setHidden(true);
      setMobileMenuOpen(false);
    } else {
      setHidden(false);
    }
    setScrolled(latest > 20);
  });

  return (
    <motion.header
      variants={{
        visible: { y: 0, opacity: 1 },
        hidden: { y: "-100%", opacity: 0 },
      }}
      animate={hidden ? "hidden" : "visible"}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-xl shadow-sm border-b border-slate-200/80 py-2.5"
          : "bg-white/90 backdrop-blur-md py-3.5 border-b border-slate-100"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Logo École SoutienPlus */}
        <div className="flex items-center flex-shrink-0">
          <Link href="/" className="cursor-pointer group flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="École SoutienPlus"
              width={210}
              height={55}
              priority
              className="h-8 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </div>

        {/* Navigation Desktop */}
        <nav
          onMouseLeave={() => setHoveredIdx(null)}
          className="hidden xl:flex items-center gap-1 bg-slate-50/90 px-3 py-1.5 rounded-full border border-slate-200/70"
        >
          {NAV_LINKS.map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="relative px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 whitespace-nowrap transition-colors duration-200 z-10 select-none"
            >
              {hoveredIdx === idx && (
                <motion.div
                  layoutId="navbar-hover-pill"
                  className="absolute inset-0 bg-white rounded-full shadow-xs border border-slate-200/50 -z-10"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              {link.label}
            </a>
          ))}
        </nav>

        {/* Navigation Desktop Moyen (1024px - 1280px) */}
        <nav className="hidden lg:flex xl:hidden items-center gap-2">
          {NAV_LINKS.slice(0, 5).map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs font-semibold text-slate-700 hover:text-blue-600 whitespace-nowrap transition-colors py-1 px-1.5"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Boutons d'Action Droite */}
        <div className="hidden lg:flex items-center gap-2.5 flex-shrink-0">
          {/* Bouton Panier avec Badge */}
          <button
            onClick={openCart}
            className="relative p-2.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200/80 transition-all cursor-pointer group"
            title="Consulter mon panier"
          >
            <ShoppingBag className="w-4 h-4 transition-transform group-hover:scale-110" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-600 text-white font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                {itemCount}
              </span>
            )}
          </button>

          <Link
            href="/login"
            className="text-slate-700 font-bold hover:text-blue-600 transition-all text-xs px-3.5 py-2 rounded-full hover:bg-slate-100 flex items-center gap-1.5 border border-slate-200"
          >
            <User className="w-3.5 h-3.5 text-blue-600" />
            <span>Se connecter</span>
          </Link>

          <a href="#contact" className="group">
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <span>Bilan Gratuit</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </a>
        </div>

        {/* Boutons Mobile */}
        <div className="flex lg:hidden items-center gap-2">
          {/* Panier Mobile */}
          <button
            onClick={openCart}
            className="relative p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>

          <Link
            href="/login"
            className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-200"
          >
            Connexion
          </Link>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menu Déroulant Mobile */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden bg-white/95 backdrop-blur-2xl border-b border-slate-200 px-5 pt-3 pb-6 shadow-xl"
          >
            <nav className="flex flex-col gap-1.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  {link.label}
                </a>
              ))}

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2 mt-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCart();
                  }}
                  className="w-full text-center py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                  <span>Mon Panier ({itemCount} articles)</span>
                </button>

                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4 text-blue-600" />
                  Espace Plateforme (Connexion)
                </Link>

                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-600/20"
                >
                  Demander un bilan gratuit
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
