export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export type AccessStatus =
  | "VALIDE_AUTORISE"
  | "VALIDE_NON_AUTORISE"
  | "NON_VALIDE_AUTORISE"
  | "NON_VALIDE_NON_AUTORISE";

export type PaymentMode =
  | "COMPTANT"
  | "ECHEANCIER_2"
  | "ECHEANCIER_3"
  | "ECHEANCIER_4";

export interface OfferDto {
  id: string;
  code: string;
  title: string;
  titleAr?: string | null;
  description: string;
  trainingType: "INITIALE" | "CONTINUE" | "SOUTIEN";
  offerKind: "UNITE" | "PACKAGE" | "ABONNEMENT";
  unitFormat: string;
  durationType: string;
  levelCode: string;
  priceDa: number;
  originalPriceDa?: number | null;
  sessionsCount: number;
  hoursPerWeek: number;
  scheduleSummary?: string | null;
  objectives: string[];
  recommended: boolean;
  level?: { code: string; labelFr: string; labelAr?: string; cycle: string };
  offerSubjects?: Array<{
    subject: {
      id: string;
      name: string;
      teacherSubjects?: Array<{
        teacher: { id: string; firstName: string; lastName: string };
      }>;
    };
  }>;
}

export interface ProfileDto {
  id: string;
  pseudo: string;
  email?: string | null;
  phone?: string | null;
  role: string;
  firstName: string;
  lastName: string;
  levelCode?: string | null;
  schoolOrigin?: string | null;
  canStudentViewFinance?: boolean;
}

export async function apiFetch<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Erreur API (${res.status})`);
  }
  return data as T;
}

export function formatDa(amount: number): string {
  return `${amount.toLocaleString("fr-DZ").replace(/,/g, " ")} DA`;
}
