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

  let assignedSubjects: SubjectItem[] = [];
  let teacherClasses: Array<{ id: string; name: string; levelCode?: string | null }> = [];
  if (!activeProfile.id.startsWith("d0000000")) {
    try {
      const [ts, rawClasses, rawSessions] = await Promise.all([
        gatewayFetch<any[]>(
          `/scolarite/teacher-subjects?teacherId=${encodeURIComponent(activeProfile.id)}`,
          { token, timeoutMs: 2500 }
        ).catch(() => []),
        gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }).catch(() => []),
        gatewayFetch<any[]>(
          `/scolarite/sessions?teacherId=${encodeURIComponent(activeProfile.id)}`,
          { token, timeoutMs: 2500 }
        ).catch(() => []),
      ]);

      const classList = Array.isArray(rawClasses) ? rawClasses : [];
      const sessionList = Array.isArray(rawSessions) ? rawSessions : [];
      const subjectMap = new Map<string, SubjectItem>();
      const classMap = new Map<string, { id: string; name: string; levelCode?: string | null }>();

      if (Array.isArray(ts)) {
        for (const item of ts) {
          if (!item?.subject) continue;
          const matchedClass = classList.find(
            (c: any) => c.levelCode && item.subject.levelCode && c.levelCode === item.subject.levelCode
          );
          if (matchedClass && !classMap.has(matchedClass.id)) {
            classMap.set(matchedClass.id, {
              id: matchedClass.id,
              name: matchedClass.name,
              levelCode: matchedClass.levelCode || null,
            });
          }
          const key = `${item.subject.id}:${matchedClass?.id || item.subject.levelCode || ""}`;
          if (!subjectMap.has(key)) {
            subjectMap.set(key, {
              id: item.subject.id,
              name: item.subject.name,
              classGroupId: matchedClass?.id || item.subject.levelCode || "",
              isMandatory: true,
              createdAt: "",
              className: matchedClass?.name || item.subject.level?.labelFr || item.subject.levelCode || "Classe",
            });
          }
        }
      }

      for (const s of sessionList) {
        if (s?.classGroup?.id && !classMap.has(s.classGroup.id)) {
          classMap.set(s.classGroup.id, {
            id: s.classGroup.id,
            name: s.classGroup.name || "Classe",
            levelCode: s.classGroup.levelCode || null,
          });
        }
        if (s?.subject?.id) {
          const clsId = s.classGroupId || s.classGroup?.id || s.subject.levelCode || "";
          const clsName = s.classGroup?.name || s.subject?.level?.labelFr || s.subject.levelCode || "Classe";
          const key = `${s.subject.id}:${clsId}`;
          if (!subjectMap.has(key)) {
            subjectMap.set(key, {
              id: s.subject.id,
              name: s.subject.name,
              classGroupId: clsId,
              isMandatory: true,
              createdAt: "",
              className: clsName,
            });
          }
        }
      }

      assignedSubjects = Array.from(subjectMap.values());
      teacherClasses = Array.from(classMap.values());
    } catch {
      // Aucun repli vers toutes les matières de l'école pour un prof réel
    }
  } else {
    assignedSubjects = MOCK_ALL_SUBJECTS_LIST;
  }

  const materialsRes = await fetchTeacherMaterialsAction();
  const initialMaterials =
    materialsRes.success && materialsRes.data
      ? materialsRes.data
      : activeProfile.id.startsWith("d0000000")
      ? getMockCourseMaterials()
      : [];

  return (
    <ProfCoursClientView
      teacher={activeProfile}
      assignedSubjects={assignedSubjects}
      initialMaterials={initialMaterials}
      allClasses={teacherClasses}
      token={token}
    />
  );
}
