import ProfCoursClientView from "../../prof/cours/ProfCoursClientView";
import { fetchTeacherMaterialsAction } from "../../prof/cours/actions";
import { Profile, SubjectItem, isAdminOrDirectionRole } from "@/lib/types";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import {
  MOCK_USERS,
  MOCK_CLASSES_LIST,
  MOCK_ALL_SUBJECTS_LIST,
  getMockCourseMaterials,
} from "@/lib/mock/mockData";

export const metadata = {
  title: "Supports & Cours Globaux | Mon École en Live",
  description: "Supervision et publication des supports de cours pour toutes les classes.",
};

export default async function AdminCoursPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  const activeProfile: Profile =
    isAdminOrDirectionRole(profile.role)
      ? (profile as Profile)
      : (MOCK_USERS.ADMIN as Profile);
  const token = await getAuthToken();

  let allClasses = MOCK_CLASSES_LIST;
  let assignedSubjects: SubjectItem[] = MOCK_ALL_SUBJECTS_LIST;

  try {
    const [rawClasses, rawSubjects] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }),
      gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }),
    ]);
    if (Array.isArray(rawClasses) && rawClasses.length > 0) {
      allClasses = rawClasses;
    }
    if (Array.isArray(rawSubjects) && rawSubjects.length > 0) {
      assignedSubjects = rawSubjects.map((s) => ({
        ...s,
        classGroupId: s.classGroupId || allClasses.find((c) => c.levelCode === s.levelCode)?.id || "",
        className: s.classGroup?.name || allClasses.find((c) => c.levelCode === s.levelCode)?.name || s.level?.labelFr || s.levelCode || "",
      }));
    }
  } catch {
    // Repli local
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
      allClasses={allClasses.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
