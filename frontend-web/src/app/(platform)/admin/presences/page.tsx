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
  const [classesData, subjectsData, teachersData] = await Promise.all([
    getAllClassesCached(),
    getAllSubjectsCached(),
    getAllTeachersCached(),
  ]);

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
      }))}
      allSubjects={subjectsData.map((s: any) => ({
        id: s.id,
        name: s.name,
      }))}
      allTeachers={teachersData.map((t: any) => ({
        id: t.id,
        firstName: t.firstName || "",
        lastName: t.lastName || "",
      }))}
    />
  );
}
