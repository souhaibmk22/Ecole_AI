export type UserRole =
  | "SUPER_ADMIN"
  | "DIRECTION"
  | "ADMIN"
  | "VIE_SCOLAIRE"
  | "PROF"
  | "ETUDIANT"
  | "PARENT";

export interface AuthUser {
  id: string;
  pseudo: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  firstName: string;
  lastName: string;
  levelCode?: string | null;
  schoolOrigin?: string | null;
  canStudentViewFinance?: boolean;
}

export const ROLE_HOME: Record<UserRole, string> = {
  SUPER_ADMIN: "/super-admin",
  DIRECTION: "/super-admin",
  ADMIN: "/admin",
  VIE_SCOLAIRE: "/vie-scolaire",
  PROF: "/prof",
  ETUDIANT: "/etudiant",
  PARENT: "/parent",
};

export const ROLE_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: "Direction / Super Admin",
  DIRECTION: "Direction Générale",
  ADMIN: "Administration Scolaire",
  VIE_SCOLAIRE: "Vie Scolaire",
  PROF: "Professeur",
  ETUDIANT: "Élève / Apprenant",
  PARENT: "Parent d'élève",
};

const STORAGE_KEY = "ecole_ai_session_v1";

export function saveSession(user: AuthUser, accessToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, accessToken }));
}

export function getSession(): { user: AuthUser; accessToken: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
