import { Suspense } from "react";
import EtudiantCoursClientView from "./EtudiantCoursClientView";
import { fetchStudentMaterialsAction } from "./actions";
import { Profile } from "@/lib/types";
import { getCurrentUserProfile, getStudentClassInfo } from "@/lib/auth/serverAuth";
import { getClassSubjectsCached } from "@/lib/cache/metadataCache";
import { MOCK_USERS, MOCK_ALL_SUBJECTS_LIST, getMockCourseMaterials } from "@/lib/mock/mockData";

export const metadata = {
  title: "Mes Supports de Cours & Documents | Mon École en Live",
  description: "Téléchargez vos polycopiés de cours, fiches mémo et vidéos pédagogiques.",
};

export default async function EtudiantCoursPage({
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

  const res = await fetchStudentMaterialsAction().catch(() => ({
    success: true,
    hasClass: true,
    accessGranted: true,
    accessStatus: undefined as string | undefined,
    reason: undefined as string | undefined,
    data: getMockCourseMaterials(),
    subjects: MOCK_ALL_SUBJECTS_LIST,
  }));

  const isBlocked = res.accessGranted === false;
  const initialMaterials =
    isBlocked
      ? []
      : res.data && res.data.length > 0
      ? res.data
      : getMockCourseMaterials();

  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-navy/50">Chargement des supports...</div>}>
      <EtudiantCoursClientView
        student={activeProfile}
        initialMaterials={initialMaterials}
        hasClass={res.hasClass !== false}
        accessStatus={res.accessStatus}
        accessReason={res.reason}
        classSubjects={classSubjects}
        initialSubjectFilter={subject || "all"}
      />
    </Suspense>
  );
}
