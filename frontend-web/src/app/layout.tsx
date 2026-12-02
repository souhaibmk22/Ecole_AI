import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/providers/SmoothScroll";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "Ecole_AI — Soutien Scolaire d'Excellence & Plateforme Intelligente (Algérie)",
    template: "%s | Ecole_AI",
  },
  description:
    "Plateforme éducative et centre de soutien scolaire en Algérie : formations à la carte en Dinars (DA), classes virtuelles, suivi administratif et espace parents-élèves.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${nunito.variable} antialiased scroll-smooth`}>
      <body className="min-h-screen flex flex-col font-sans bg-blue-vlight text-navy relative overflow-x-hidden">
        <div className="noise-overlay"></div>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
