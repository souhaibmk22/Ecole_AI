import ProfCoursClientView from "./ProfCoursClientView";
import { fetchTeacherMaterialsAction } from "./actions";
import { Profile, SubjectItem } from "@/lib/types";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { MOCK_USERS, MOCK_ALL_SUBJECTS_LIST, getMockCourseMaterials } from "@/lib/mock/mockData";

export const metadata = {
  title: "Supports de Cours & Ressources | Mon École en Live",
  description: "Espace de publication des polycopiés, vidéos et liens pour les élèves.",
};

export default async function ProfCoursPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  const activeProfile: Profile =
    profile.role === "PROF" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.PROF as Profile);
  const token = await getAuthToken();

  let assignedSubjects: SubjectItem[] = MOCK_ALL_SUBJECTS_LIST;
  if (!activeProfile.id.startsWith("d0000000")) {
    try {
      const ts = await gatewayFetch<any[]>(
        `/scolarite/teacher-subjects?teacherId=${encodeURIComponent(activeProfile.id)}`,
        { token, timeoutMs: 2500 }
      );
      if (Array.isArray(ts) && ts.length > 0) {
        assignedSubjects = ts
          .filter((t) => t.subject)
          .map((t) => ({
            id: t.subject.id,
            name: t.subject.name,
            classGroupId: t.subject.levelCode || "",
            isMandatory: true,
            createdAt: "",
            className: t.subject.levelCode || "Groupe",
          }));
      }
    } catch {
      // Repli local
    }
  }

  const materialsRes = await fetchTeacherMaterialsAction();
  const initialMaterials =
    materialsRes.success && materialsRes.data && materialsRes.data.length > 0
      ? materialsRes.data
      : getMockCourseMaterials();

  return (
    <ProfCoursClientView
      teacher={activeProfile}
      assignedSubjects={assignedSubjects}
      initialMaterials={initialMaterials}
      token={token}
    />
  );
}
