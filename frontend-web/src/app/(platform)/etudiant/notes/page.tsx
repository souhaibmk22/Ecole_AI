import EtudiantNotesClientView from "./EtudiantNotesClientView";
import { fetchStudentGradesSummaryAction } from "./actions";
import { Profile } from "@/lib/types";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS } from "@/lib/mock/mockData";

export const metadata = {
  title: "Mes Notes & Moyennes | Mon École en Live",
  description: "Consultez votre relevé de notes, moyennes par matière et appréciations.",
};

export default async function EtudiantNotesPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ETUDIANT;
  const activeProfile: Profile =
    profile.role === "ETUDIANT" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.ETUDIANT as Profile);

  const res = await fetchStudentGradesSummaryAction();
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
    />
  );
}
