import { Suspense } from "react";
import EtudiantDevoirsClientView from "./EtudiantDevoirsClientView";
import { fetchStudentAssignmentsAction } from "./actions";
import { Profile } from "@/lib/types";
import { getCurrentUserProfile, getStudentClassInfo, getAuthToken } from "@/lib/auth/serverAuth";
import { getClassSubjectsCached } from "@/lib/cache/metadataCache";
import { gatewayFetch } from "@/lib/api";
import { MOCK_USERS, MOCK_ALL_SUBJECTS_LIST, getMockAssignments } from "@/lib/mock/mockData";

export const metadata = {
  title: "Mes Devoirs & Évaluations | Mon École en Live",
  description: "Consultez vos devoirs et déposez vos travaux scolaires en ligne.",
};

export default async function EtudiantDevoirsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { subject } = await searchParams;
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ETUDIANT;
  const activeProfile: Profile =
    profile.role === "ETUDIANT" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.ETUDIANT as Profile);

  const { classId } = await getStudentClassInfo(activeProfile.id);
  let classSubjects = classId ? await getClassSubjectsCached(classId).catch(() => []) : [];
  if (!classSubjects || classSubjects.length === 0) {
    classSubjects = MOCK_ALL_SUBJECTS_LIST;
  }

  const [res, token] = await Promise.all([
    fetchStudentAssignmentsAction(),
    getAuthToken(),
  ]);
  const initialAssignments = res.data as any;

  let packExhausted = false;
  let packEndedAt: string | null = null;
  if (activeProfile.role === "ETUDIANT" && activeProfile.id) {
    try {
      const access = await gatewayFetch<any>(
        `/enrollments/student/${encodeURIComponent(activeProfile.id)}/access`,
        { token, timeoutMs: 10000 }
      );
      packExhausted = Boolean(access?.packExhausted);
      packEndedAt = access?.packEndedAt || null;
    } catch {
      // Ne bloque pas l'affichage en cas de timeout temporaire
    }
  }

  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-navy/50">Chargement des devoirs...</div>}>
      <EtudiantDevoirsClientView
        student={activeProfile}
        initialAssignments={initialAssignments}
        hasClass={true}
        classSubjects={classSubjects}
        initialSubjectFilter={subject || "all"}
        packExhausted={packExhausted}
        packEndedAt={packEndedAt}
      />
    </Suspense>
  );
}
