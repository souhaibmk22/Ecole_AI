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
import { CartProvider } from "@/context/CartContext";
import CartDrawerModal from "@/components/cart/CartDrawerModal";
import FicheUniteModal from "@/components/cart/FicheUniteModal";

export const metadata = {
  title: "Ecole_AI | Soutien Scolaire d'Excellence & Plateforme Intelligente",
  description:
    "Accompagnement sur-mesure en Algérie (5AP, 4AM BEM, 3AS BAC, Formation Continue) avec tarification claire en Dinars Algériens (DA).",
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

        <CartDrawerModal />
        <FicheUniteModal />
      </main>
    </CartProvider>
  );
}
