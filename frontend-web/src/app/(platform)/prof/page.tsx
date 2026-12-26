import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";
import ProfDashboardClientView from "./ProfDashboardClientView";
import { Profile } from "@/lib/types";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { MOCK_PROF_SUBJECTS, MOCK_MEETINGS } from "@/lib/mock/mockData";

export default async function ProfDashboard() {
  const { user, profile } = await requireAuthRole(["PROF", "SUPER_ADMIN", "DIRECTION", "ADMIN"]);
  const token = await getAuthToken();

  const meetingsRes = await fetchUserMeetingsAction();
  const initialMeetings =
    meetingsRes.success && meetingsRes.data && meetingsRes.data.length > 0
      ? meetingsRes.data
      : MOCK_MEETINGS;

  let assignedSubjects: any[] = MOCK_PROF_SUBJECTS;
  let directsCount = 2;
  let devoirsCount = 4;

  if (!user.id.startsWith("d0000000")) {
    try {
      const [ts, sessions, assignmentsRes] = await Promise.all([
        gatewayFetch<any[]>(`/scolarite/teacher-subjects?teacherId=${encodeURIComponent(user.id)}`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any[]>(`/scolarite/sessions?teacherId=${encodeURIComponent(user.id)}`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any>(`/pedagogie/assignments?teacherId=${encodeURIComponent(user.id)}&page=1&limit=1`, { token, timeoutMs: 2500 }).catch(() => null),
      ]);

      if (Array.isArray(ts) && ts.length > 0) {
        assignedSubjects = ts.map((item) => ({
          subjectId: item.subjectId,
          subjects: {
            id: item.subject?.id || item.subjectId,
            name: item.subject?.name || "Matière",
            isMandatory: true,
            classes: {
              id: item.subject?.levelCode || "cls",
              name: item.subject?.levelCode || "Groupe",
              level: item.subject?.levelCode || "",
              cycle: "Soutien",
            },
          },
        }));
      }

      if (Array.isArray(sessions)) {
        directsCount = sessions.filter((s) => s.status === "SCHEDULED" || s.status === "LIVE").length;
      }

      if (typeof assignmentsRes?.total === "number") {
        devoirsCount = assignmentsRes.total;
      }
    } catch {
      // Repli local
    }
  }

  return (
    <ProfDashboardClientView
      teacher={profile as Profile}
      assignedSubjects={assignedSubjects}
      initialMeetings={initialMeetings}
      directsCount={directsCount}
      devoirsCount={devoirsCount}
    />
  );
}
