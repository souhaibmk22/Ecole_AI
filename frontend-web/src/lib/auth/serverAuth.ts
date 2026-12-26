import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Profile, Role, isDirectionRole } from "@/lib/types";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { MOCK_CLASSES_LIST } from "@/lib/mock/mockData";

export interface AuthenticatedSessionUser {
  id: string;
  email: string;
  createdAt: string;
  aud: string;
  user_metadata: Record<string, any>;
  app_metadata: Record<string, any>;
}

function normalizeCookieProfile(raw: any): Profile {
  return {
    id: raw.id,
    pseudo: raw.pseudo,
    role: ((raw.role || "ETUDIANT").toUpperCase()) as Role,
    firstName: raw.firstName ?? null,
    lastName: raw.lastName ?? null,
    email: raw.email || (raw.pseudo ? `${raw.pseudo}@ecole-ai.dz` : ""),
    phone: raw.phone ?? null,
    avatarUrl: raw.avatarUrl ? resolveStorageUrl(raw.avatarUrl) : null,
    levelCode: raw.levelCode ?? null,
    canStudentViewFinance: raw.canStudentViewFinance,
    className: raw.className ?? raw.level?.labelFr ?? raw.levelCode ?? null,
    classGroupId: raw.classGroupId ?? null,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export const getAuthToken = cache(async (): Promise<string | null> => {
  try {
    const cookieStore = await cookies();
    return cookieStore.get("ecole_jwt")?.value || null;
  } catch {
    return null;
  }
});

export const getAuthenticatedUser = cache(async (): Promise<AuthenticatedSessionUser | null> => {
  try {
    const cookieStore = await cookies();
    const demoCookie = cookieStore.get("demo_user")?.value;
    if (demoCookie) {
      const parsed = JSON.parse(decodeURIComponent(demoCookie));
      return {
        id: parsed.id,
        email: parsed.email || (parsed.pseudo ? `${parsed.pseudo}@ecole-ai.dz` : ""),
        createdAt: parsed.createdAt || new Date().toISOString(),
        aud: "authenticated",
        user_metadata: parsed,
        app_metadata: {},
      };
    }
  } catch {
    // ignore
  }
  return null;
});

export const getCurrentUserProfile = cache(async (): Promise<Profile | null> => {
  try {
    const cookieStore = await cookies();
    const demoCookie = cookieStore.get("demo_user")?.value;
    if (!demoCookie) return null;

    const parsed = JSON.parse(decodeURIComponent(demoCookie));
    const token = cookieStore.get("ecole_jwt")?.value || null;

    if (token && parsed?.id && !String(parsed.id).startsWith("d0000000")) {
      try {
        const fresh = await gatewayFetch<Profile>(`/users/${parsed.id}`, {
          token,
          timeoutMs: 2000,
        });
        if (fresh?.id) {
          return normalizeCookieProfile(fresh);
        }
      } catch {
        // Repli immédiat sur la session cookie
      }
    }

    return normalizeCookieProfile(parsed);
  } catch {
    return null;
  }
});

export const getStudentClassInfo = cache(
  async (studentId: string): Promise<{ classId: string | null; className: string | null }> => {
    const token = await getAuthToken();
    if (studentId && !studentId.startsWith("d0000000")) {
      try {
        const [enrollments, classes] = await Promise.all([
          gatewayFetch<any[]>(`/enrollments?studentId=${encodeURIComponent(studentId)}`, {
            token,
            timeoutMs: 2500,
          }),
          gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }),
        ]);

        const activeEnr = (enrollments || []).find((e) => e.classGroupId) || enrollments?.[0];
        if (activeEnr?.classGroupId) {
          const cls = (classes || []).find((c) => c.id === activeEnr.classGroupId);
          return {
            classId: activeEnr.classGroupId,
            className: cls?.name || "Groupe PFE",
          };
        }
        if (classes && classes.length > 0) {
          return {
            classId: classes[0].id,
            className: classes[0].name,
          };
        }
      } catch {
        // Repli local
      }
    }

    const profile = await getCurrentUserProfile();
    if (profile?.classGroupId) {
      const found = MOCK_CLASSES_LIST.find((c) => c.id === profile.classGroupId);
      return {
        classId: profile.classGroupId,
        className: profile.className || found?.name || "Groupe Excellence 3AS",
      };
    }

    return {
      classId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
    };
  }
);

export async function requireAuthUser() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAuthRole(allowedRoles: string[]) {
  const user = await requireAuthUser();
  const profile = await getCurrentUserProfile();
  const upperAllowed = allowedRoles.map((r) => r.toUpperCase());

  if (!profile) {
    redirect("/login");
  }

  const allowed =
    upperAllowed.includes(profile.role) ||
    (isDirectionRole(profile.role) && upperAllowed.includes("SUPER_ADMIN")) ||
    (profile.role === "VIE_SCOLAIRE" && upperAllowed.includes("ADMIN"));

  if (!allowed) {
    redirect("/login");
  }

  return { user, profile };
}
