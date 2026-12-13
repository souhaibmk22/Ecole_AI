"use client";

import { motion, useScroll, useMotionValueEvent, AnimatePresence } from "framer-motion";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, User, ShoppingBag, Shield } from "lucide-react";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { label: "Accueil", href: "/#hero" },
  { label: "Nos Formules", href: "/#offres" },
  { label: "Catalogue (DA)", href: "/#catalogue" },
  { label: "Qui sommes-nous ?", href: "/#qui-sommes-nous" },
  { label: "Méthode", href: "/#plateforme" },
  { label: "Avis", href: "/#avis" },
  { label: "Contact", href: "/#contact" },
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
        {/* Même Logo que monecolenlive */}
        <div className="flex items-center flex-shrink-0">
          <Link href="/" className="cursor-pointer group flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Ecole_AI — Mon École en Live"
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
            <Link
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
            </Link>
          ))}
        </nav>

        {/* Actions Droite */}
        <div className="hidden lg:flex items-center gap-2.5 flex-shrink-0">
          <button
            data-testid="open-cart-btn"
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
            data-testid="navbar-login-btn"
            href="/login"
            className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <User className="w-3.5 h-3.5 text-teal-400" />
            <span>Se connecter</span>
          </Link>

          <Link
            href="/admin"
            className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            <span>Caisse DA</span>
          </Link>
        </div>

        {/* Bouton Menu Mobile */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            onClick={openCart}
            className="relative p-2 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
          >
            <ShoppingBag className="w-4 h-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-600 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-100 text-slate-700"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-semibold text-slate-700 hover:text-blue-600"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 flex gap-2">
              <Link
                href="/etudiant"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold"
              >
                Espace Élève
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Caisse &amp; Admin
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
