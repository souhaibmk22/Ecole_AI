import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

import SmoothScroll from "@/components/providers/SmoothScroll";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://monecoleenligne.vercel.app"),
  title: {
    default: "École SoutienPlus — Plateforme de soutien scolaire en Algérie",
    template: "%s | École SoutienPlus",
  },
  description:
    "Plateforme éducative algérienne de soutien scolaire : cours en direct, devoirs auto-corrigés, suivi des présences et espace parents-élèves (tarifs en DA).",
  keywords: [
    "école en ligne",
    "cours de soutien algérie",
    "soutien scolaire",
    "BEM BAC",
    "École SoutienPlus",
  ],
  authors: [{ name: "École SoutienPlus" }],
  creator: "École SoutienPlus",
  publisher: "École SoutienPlus",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://monecoleenligne.vercel.app",
    title: "École SoutienPlus — Plateforme de soutien scolaire en Algérie",
    description:
      "Plateforme éducative algérienne avec visioconférences, devoirs auto-corrigés et suivi des présences.",
    siteName: "École SoutienPlus",
    images: [
      {
        url: "/icon.png",
        width: 512,
        height: 512,
        alt: "École SoutienPlus Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "École SoutienPlus",
    description:
      "Plateforme scolaire en direct avec visioconférences interactives, devoirs et suivi des notes.",
    images: ["/icon.png"],
  },
  robots: {
    index: true,
    follow: true,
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
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
