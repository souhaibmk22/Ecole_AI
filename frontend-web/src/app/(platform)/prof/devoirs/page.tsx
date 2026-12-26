import ProfDevoirsClientView from "./ProfDevoirsClientView";
import { fetchTeacherAssignmentsAction } from "./actions";
import { Profile, SubjectItem } from "@/lib/types";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import {
  MOCK_USERS,
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_TEACHERS_LIST,
  getMockAssignments,
} from "@/lib/mock/mockData";

export const metadata = {
  title: "Devoirs & Corrections | Mon École en Live",
  description: "Espace de gestion des devoirs, notation et suivi des copies d'élèves.",
};

export default async function ProfDevoirsPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  const activeProfile: Profile =
    profile.role === "PROF" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.PROF as Profile);
  const token = await getAuthToken();

  let assignedSubjects: SubjectItem[] = MOCK_ALL_SUBJECTS_LIST;
  let allTeachers = MOCK_TEACHERS_LIST;

  try {
    const [ts, rawTeachers] = await Promise.all([
      !activeProfile.id.startsWith("d0000000")
        ? gatewayFetch<any[]>(`/scolarite/teacher-subjects?teacherId=${encodeURIComponent(activeProfile.id)}`, { token, timeoutMs: 2500 }).catch(() => [])
        : Promise.resolve([]),
      gatewayFetch<any[]>("/users?role=PROF", { token, timeoutMs: 2500 }).catch(() => []),
    ]);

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
      : getMockAssignments("PROF");

  return (
    <ProfDevoirsClientView
      teacher={activeProfile}
      assignedSubjects={assignedSubjects}
      initialAssignments={initialAssignments}
      allTeachers={allTeachers}
    />
  );
}
