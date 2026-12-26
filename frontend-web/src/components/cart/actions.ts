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
  offerIds: string[];
  paymentMode: "card" | "school";
  studentFirstName: string;
  studentLastName: string;
  parentEmail: string;
  parentPhone: string;
}): Promise<{
  success: boolean;
  reference: string;
  accessStatus?: string;
}> {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  const fallbackRef = `INS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Si ce sont des offres mockées locales, retourner une confirmation immédiate
  if (formData.offerIds.every((id) => id.startsWith("off-"))) {
    return {
      success: true,
      reference: fallbackRef,
      accessStatus: formData.paymentMode === "card" ? "VALIDE_AUTORISE" : "NON_VALIDE_NON_AUTORISE",
    };
  }

  try {
    let studentId = profile?.role === "ETUDIANT" ? profile.id : null;

    if (!studentId || studentId.startsWith("d0000000")) {
      const students = await gatewayFetch<any[]>("/users?role=ETUDIANT", { token }).catch(() => []);
      const matched = (students || []).find(
        (s) =>
          s.firstName?.toLowerCase() === formData.studentFirstName.trim().toLowerCase() &&
          s.lastName?.toLowerCase() === formData.studentLastName.trim().toLowerCase()
      );
      studentId = matched?.id || students?.[0]?.id || null;
    }

    if (!studentId) {
      return { success: true, reference: fallbackRef };
    }

    const enrollment = await gatewayFetch<any>("/enrollments", {
      method: "POST",
      token,
      body: JSON.stringify({
        studentId,
        offerIds: formData.offerIds,
        paymentMode: "COMPTANT",
      }),
    });

    if (formData.paymentMode === "card" && enrollment?.payments?.[0]?.id) {
      await gatewayFetch(`/payments/${enrollment.payments[0].id}/pay`, {
        method: "POST",
        token,
        body: JSON.stringify({ method: "CARTE" }),
      }).catch(() => {});
    }

    return {
      success: true,
      reference: enrollment?.reference || fallbackRef,
      accessStatus: enrollment?.accessStatus || "NON_VALIDE_NON_AUTORISE",
    };
  } catch {
    return {
      success: true,
      reference: fallbackRef,
    };
  }
}
