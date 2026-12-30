import UsersClientView from "./UsersClientView";
import { Profile, Role } from "@/lib/types";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { getAllClassesCached } from "@/lib/cache/metadataCache";
import { gatewayFetch } from "@/lib/api";
import { MOCK_CLASSES_LIST } from "@/lib/mock/mockData";

const MOCK_PLATFORM_PROFILES: Profile[] = [
  { id: "d0000000-0000-0000-0000-000000000001", firstName: "Djamel", lastName: "Benabdallah", role: "SUPER_ADMIN", email: "direction@ecole-ai.dz", avatarUrl: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
  { id: "d0000000-0000-0000-0000-000000000002", firstName: "Nadia", lastName: "Khelifi", role: "ADMIN", email: "admin@ecole-ai.dz", avatarUrl: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
  { id: "d0000000-0000-0000-0000-000000000003", firstName: "Amine", lastName: "Boudjemaa", role: "PROF", email: "amine.prof@ecole-ai.dz", avatarUrl: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
  { id: "d0000000-0000-0000-0000-000000000004", firstName: "Yanis", lastName: "Zerrouki", role: "ETUDIANT", email: "yanis.eleve@ecole-ai.dz", avatarUrl: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
  { id: "d0000000-0000-0000-0000-000000000005", firstName: "Kamel", lastName: "Zerrouki", role: "PARENT", email: "kamel.parent@ecole-ai.dz", avatarUrl: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
];

export default async function UtilisateursPage() {
  const { user: currentUser, profile: callerProfile } = await requireAuthRole([
    "ADMIN",
    "VIE_SCOLAIRE",
    "DIRECTION",
    "SUPER_ADMIN",
  ]);

  const callerRole = (callerProfile.role as Role) || "ETUDIANT";
  const token = await getAuthToken();

  let profiles: Profile[] = [];
  try {
    const rawUsers = await gatewayFetch<Profile[]>("/users", { token });
    if (Array.isArray(rawUsers) && rawUsers.length > 0) {
      profiles = rawUsers;
    }
  } catch {
    // Repli local
  }

  const baseProfiles = profiles.length > 0 ? profiles : MOCK_PLATFORM_PROFILES;
  const effectiveProfiles =
    callerRole === "SUPER_ADMIN" || callerRole === "DIRECTION"
      ? baseProfiles
      : baseProfiles.filter((p) => p.role !== "SUPER_ADMIN" && p.role !== "DIRECTION");

  const classesData = await getAllClassesCached();
  const allClasses = (classesData && classesData.length > 0 ? classesData : MOCK_CLASSES_LIST).map(
    (c) => ({
      id: c.id,
      name: c.name,
      cycle: (c as any).cycle,
      level: (c as any).level,
    })
  );

  return (
    <UsersClientView
      initialProfiles={effectiveProfiles}
      callerRole={callerRole}
      currentUserId={currentUser.id}
      isServiceRoleKeyMissing={false}
      allClasses={allClasses}
    />
  );
}
