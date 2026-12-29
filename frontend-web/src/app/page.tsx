import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import Concept from "@/components/sections/Concept";
import PourQui from "@/components/sections/PourQui";
import CatalogueOffres from "@/components/sections/CatalogueOffres";
import Timeline from "@/components/sections/Timeline";
import Temoignages from "@/components/sections/Temoignages";
import FAQ from "@/components/sections/FAQ";
import Contact from "@/components/sections/Contact";
import SiteVisitTracker from "@/components/sections/SiteVisitTracker";
import { CartProvider } from "@/context/CartContext";
import CartDrawerModal from "@/components/cart/CartDrawerModal";
import FicheUniteModal from "@/components/cart/FicheUniteModal";

export const metadata = {
  title: "École SoutienPlus | Soutien Scolaire d'Excellence & Réussite",
  description:
    "Accompagnement sur-mesure pour la réussite de chaque élève. Soutien régulier, stages vacances, préparation examens et cours particuliers du primaire au supérieur.",
};

export default function Home() {
  return (
    <CartProvider>
      <main className="flex flex-col min-h-screen bg-white text-slate-900">
        <Navbar />
        <Hero />
        <Concept />
        <PourQui />
        <CatalogueOffres />
        <Timeline />
        <Temoignages />
        <FAQ />
        <Contact />
        <Footer />
        <SiteVisitTracker />

        {/* Modals & Slide-over Drawers */}
        <CartDrawerModal />
        <FicheUniteModal />
      </main>
    </CartProvider>
  );
}
