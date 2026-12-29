"use server";

import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { OfferItem } from "@/context/CartContext";

const OFFER_CATEGORY_LABEL: Record<string, { key: OfferItem["category"]; label: string }> = {
  SOUTIEN_REGULIER: { key: "soutien_regulier", label: "Soutien régulier" },
  COURS_TD: { key: "soutien_regulier", label: "Cours + TD" },
  COURS: { key: "soutien_regulier", label: "Cours" },
  TD: { key: "soutien_regulier", label: "TD / Exercices" },
  TP: { key: "soutien_regulier", label: "TP Pratique" },
  STAGE_INTENSIF: { key: "stage_intensif", label: "Stage intensif" },
  ATELIER: { key: "stage_intensif", label: "Atelier" },
  EXAMEN_BLANC: { key: "preparation_examens", label: "Préparation examens" },
  PACK_NIVEAU: { key: "preparation_examens", label: "Pack complet" },
  COURS_PARTICULIER: { key: "cours_particulier", label: "Cours particulier" },
};

function toOfferItem(dto: any): OfferItem {
  const cat = OFFER_CATEGORY_LABEL[String(dto?.category || "").toUpperCase()] || {
    key: "soutien_regulier" as const,
    label: dto?.category || "Soutien scolaire",
  };
  const cycle = String(dto?.level?.cycle || "").toUpperCase();
  const levelKey: OfferItem["level"] =
    cycle === "PRIMAIRE"
      ? "primaire"
      : cycle === "COLLEGE" || cycle === "CEM"
        ? "college"
        : cycle === "SUPERIEUR"
          ? "superieur"
          : "lycee";
  const sessions = Number(dto?.sessionsCount || 0);
  const price = Number(dto?.priceDa || dto?.monthlyPriceDa || 0);
  const isIndividual = cat.key === "cours_particulier";

  return {
    id: dto.id,
    title: dto.title || "Offre pédagogique",
    category: cat.key,
    categoryLabel: cat.label,
    level: levelKey,
    levelLabel: dto?.level?.labelFr || dto?.levelCode || "Lycée",
    subject: dto?.subject?.name || dto?.title || "Multi-matières",
    format: isIndividual ? "individuel" : "collectif",
    formatLabel: isIndividual ? "Individuel" : "Groupe réduit",
    price,
    priceUnit: String(dto?.durationType || "").toUpperCase() === "MENSUEL" ? "mois" : "pack",
    monthlyRate: dto?.monthlyPriceDa ? Number(dto.monthlyPriceDa) : price,
    quarterlyRate: dto?.quarterlyPriceDa ? Number(dto.quarterlyPriceDa) : undefined,
    durationLabel: sessions > 0 ? `${sessions} séances` : dto?.durationLabel || "Trimestre",
    schedule: dto?.scheduleLabel || "Selon emploi du temps",
    teacher: {
      name: dto?.teacher ? `${dto.teacher.firstName || ""} ${dto.teacher.lastName || ""}`.trim() : "Équipe pédagogique",
      role: "Enseignant qualifié",
      experience: "École SoutienPlus",
    },
    description: dto?.description || "Accompagnement pédagogique complet avec suivi continu.",
    objectives: Array.isArray(dto?.objectives) && dto.objectives.length > 0
      ? dto.objectives
      : ["Maîtriser les notions essentielles du programme", "S'entraîner sur des exercices progressifs"],
    recommended: Boolean(dto?.isPopular || dto?.recommended),
  };
}

export async function fetchCatalogueOffersAction(): Promise<{
  success: boolean;
  offers: OfferItem[];
}> {
  try {
    const rawOffers = await gatewayFetch<any[]>("/catalogue/offers", {
      timeoutMs: 3000,
    });
    if (Array.isArray(rawOffers) && rawOffers.length > 0) {
      return {
        success: true,
        offers: rawOffers.map(toOfferItem),
      };
    }
  } catch {
    // Repli local si api-gateway hors-ligne
  }
  return { success: false, offers: [] };
}

export async function submitCartEnrollmentAction(formData: {
  enrollmentType?: "PARENT_AND_CHILD" | "STUDENT_ONLY";
  offerIds: string[];
  offerTitles?: string[];
  totalAmountDa?: number;
  paymentMode: "card" | "school";
  studentFirstName: string;
  studentLastName: string;
  studentLevel?: string;
  parentFirstName?: string;
  parentLastName?: string;
  parentEmail: string;
  parentPhone: string;
  campus?: string;
}): Promise<{
  success: boolean;
  reference: string;
  accessStatus?: string;
  message?: string;
}> {
  try {
    const res = await gatewayFetch<any>("/public/pre-enrollment", {
      method: "POST",
      body: JSON.stringify({
        enrollmentType: formData.enrollmentType || "PARENT_AND_CHILD",
        studentFirstName: formData.studentFirstName,
        studentLastName: formData.studentLastName,
        studentLevel: formData.studentLevel || "3AS",
        parentFirstName: formData.parentFirstName || "",
        parentLastName: formData.parentLastName || "",
        parentEmail: formData.parentEmail,
        parentPhone: formData.parentPhone,
        campus: formData.campus || "Campus Sidi Bel Abbès",
        paymentMode: formData.paymentMode === "card" ? "VIREMENT_BARIDIMOB" : "GUICHET_ESPECES",
        offerIds: formData.offerIds,
        offerTitles: formData.offerTitles || [],
        totalAmountDa: formData.totalAmountDa || 0,
      }),
    });

    return {
      success: true,
      reference: res?.reference || `PRE-${new Date().getFullYear()}`,
      accessStatus: "EN_ATTENTE_VALIDATION",
      message: res?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      reference: "",
      message: err?.message || "Erreur lors de l'envoi de votre pré-inscription.",
    };
  }
}
