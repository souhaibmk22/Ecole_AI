import EtudiantNotesClientView from "./EtudiantNotesClientView";
import { fetchStudentGradesSummaryAction } from "./actions";
import { Profile } from "@/lib/types";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS } from "@/lib/mock/mockData";

export const metadata = {
  title: "Mes Notes & Moyennes | Mon École en Live",
  description: "Consultez votre relevé de notes, moyennes par matière et appréciations.",
};

export default async function EtudiantNotesPage() {
  const [profileRaw, token] = await Promise.all([
    getCurrentUserProfile(),
    getAuthToken(),
  ]);
  const profile = profileRaw || MOCK_USERS.ETUDIANT;
  const activeProfile: Profile =
    profile.role === "ETUDIANT" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.ETUDIANT as Profile);

  const [res, reports] = await Promise.all([
    fetchStudentGradesSummaryAction(),
    !activeProfile.id.startsWith("d0000000")
      ? gatewayFetch<any[]>(
          `/pedagogie/students/${encodeURIComponent(activeProfile.id)}/reports`,
          { token, timeoutMs: 3500 }
        ).catch(() => [])
      : Promise.resolve([]),
  ]);
  const report = res.data || {
    overallAverage: 17.5,
    totalEvaluations: 4,
    highestGrade: 18,
    lowestGrade: 16.5,
    subjectsSummary: [],
  };

  return (
    <EtudiantNotesClientView
      student={activeProfile}
      report={report}
      evaluationReports={Array.isArray(reports) ? reports : []}
    />
  );
}
