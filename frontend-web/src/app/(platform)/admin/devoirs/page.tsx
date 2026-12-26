import ProfDevoirsClientView from "../../prof/devoirs/ProfDevoirsClientView";
import { fetchTeacherAssignmentsAction } from "../../prof/devoirs/actions";
import { Profile, SubjectItem, isAdminOrDirectionRole } from "@/lib/types";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import {
  MOCK_USERS,
  MOCK_CLASSES_LIST,
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_TEACHERS_LIST,
  getMockAssignments,
} from "@/lib/mock/mockData";

export const metadata = {
  title: "Devoirs & Évaluations Globaux | Mon École en Live",
  description: "Supervision de tous les devoirs et copies des élèves de l'école.",
};

export default async function AdminDevoirsPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  const activeProfile: Profile =
    isAdminOrDirectionRole(profile.role)
      ? (profile as Profile)
      : (MOCK_USERS.ADMIN as Profile);
  const token = await getAuthToken();

  let allClasses = MOCK_CLASSES_LIST;
  let assignedSubjects: SubjectItem[] = MOCK_ALL_SUBJECTS_LIST;
  let allTeachers = MOCK_TEACHERS_LIST;

  try {
    const [rawClasses, rawSubjects, rawTeachers] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }),
      gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }),
      gatewayFetch<any[]>("/users?role=PROF", { token, timeoutMs: 2500 }),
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
    if (Array.isArray(rawTeachers) && rawTeachers.length > 0) {
      allTeachers = rawTeachers;
    }
  } catch {
    // Repli local
  }

  const assignmentsRes = await fetchTeacherAssignmentsAction();
  const initialAssignments =
    assignmentsRes.success && assignmentsRes.data && assignmentsRes.data.length > 0
      ? assignmentsRes.data
      : getMockAssignments("ADMIN");

  return (
    <ProfDevoirsClientView
      teacher={activeProfile}
      assignedSubjects={assignedSubjects}
      initialAssignments={initialAssignments}
      allClasses={allClasses.map((c) => ({ id: c.id, name: c.name }))}
      allTeachers={allTeachers}
    />
  );
}
