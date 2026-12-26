import EtudiantPlanningClientView from "./EtudiantPlanningClientView";
import { Profile } from "@/lib/types";
import { getCurrentUserProfile, getStudentClassInfo } from "@/lib/auth/serverAuth";
import { fetchStudentLiveSessionsAction } from "@/app/(platform)/prof/planning/actions";
import { MOCK_USERS } from "@/lib/mock/mockData";

export default async function EtudiantPlanningPage() {
  const profile = (await getCurrentUserProfile()) || (MOCK_USERS.ETUDIANT as Profile);
  const [sessionsRes, classInfo] = await Promise.all([
    fetchStudentLiveSessionsAction(),
    getStudentClassInfo(profile.id),
  ]);

  return (
    <EtudiantPlanningClientView
      student={{
        ...profile,
        firstName: profile.firstName || "Élève",
        lastName: profile.lastName || "",
        email: profile.email || "",
        className: classInfo.className || profile.className || "Groupe",
      }}
      initialSessions={sessionsRes.data}
      hasEnrolledClass={true}
    />
  );
}
