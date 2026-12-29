import PresencesClientView from "./PresencesClientView";
import { LiveSession } from "@/lib/types";
import {
  getAllClassesCached,
  getAllSubjectsCached,
  getAllTeachersCached,
} from "@/lib/cache/metadataCache";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken } from "@/lib/auth/serverAuth";
import { getMockLiveSessions } from "@/lib/mock/mockData";

export const dynamic = "force-dynamic";

export default async function AdminPresencesPage() {
  const token = await getAuthToken();
  const [classesData, subjectsData, teachersData, studentsData, enrollmentsData] = await Promise.all([
    getAllClassesCached(),
    getAllSubjectsCached(),
    getAllTeachersCached(),
    gatewayFetch<any[]>("/users?role=ETUDIANT", { token, timeoutMs: 3000 }).catch(() => []),
    gatewayFetch<any[]>("/enrollments", { token, timeoutMs: 3000 }).catch(() => []),
  ]);

  const studentClassMap = new Map<string, string[]>();
  if (Array.isArray(enrollmentsData)) {
    for (const enr of enrollmentsData) {
      if (enr.studentId && enr.classGroupId) {
        const list = studentClassMap.get(enr.studentId) || [];
        if (!list.includes(enr.classGroupId)) list.push(enr.classGroupId);
        studentClassMap.set(enr.studentId, list);
      }
    }
  }

  let sessions: LiveSession[] = [];
  try {
    const rawSessions = await gatewayFetch<any[]>("/scolarite/sessions", { token });
    if (Array.isArray(rawSessions) && rawSessions.length > 0) {
      sessions = rawSessions.map((s) => ({
        ...s,
        roomName: s.roomName || `ecole-ai-${s.id}`,
        replayUrl: s.replayUrl ? resolveStorageUrl(s.replayUrl) : null,
        className: s.classGroup?.name || s.subject?.level?.labelFr || "Classe",
        subject: s.subject
          ? {
              ...s.subject,
              classGroupId: s.classGroupId || s.subject.levelCode || "",
              className: s.classGroup?.name || s.subject.level?.labelFr || "Classe",
              isMandatory: true,
            }
          : null,
        attendance: Array.isArray(s.attendances)
          ? s.attendances.map((a: any) => ({
              ...a,
              present: a.status === "PRESENT" || a.status === "RETARD",
            }))
          : [],
      }));
    }
  } catch {
    // Repli local
  }

  return (
    <PresencesClientView
      initialSessions={sessions.length > 0 ? sessions : getMockLiveSessions()}
      allClasses={classesData.map((c: any) => ({
        id: c.id,
        name: c.name,
        level: c.level || "",
        cycle: c.cycle || "",
        levelCode: c.levelCode || null,
      }))}
      allSubjects={subjectsData.map((s: any) => ({
        id: s.id,
        name: s.name,
        classGroupId: s.classGroupId || "",
        className: s.className || "",
        levelCode: s.levelCode || null,
      }))}
      allTeachers={teachersData.map((t: any) => ({
        id: t.id,
        firstName: t.firstName || "",
        lastName: t.lastName || "",
      }))}
      allStudents={(Array.isArray(studentsData) ? studentsData : []).map((s: any) => ({
        id: s.id,
        firstName: s.firstName || "",
        lastName: s.lastName || "",
        classGroupIds: studentClassMap.get(s.id) || [],
      }))}
    />
  );
}
