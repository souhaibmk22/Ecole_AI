import { Suspense } from "react";
import ProfPlanningClientView from "./ProfPlanningClientView";
import { Profile, Role, SubjectItem } from "@/lib/types";
import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";
import { fetchTeacherLiveSessionsAction } from "./actions";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { MOCK_ALL_SUBJECTS_LIST, MOCK_MEETINGS, MOCK_USERS } from "@/lib/mock/mockData";

export default async function ProfPlanningPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  const token = await getAuthToken();
  const teacherProfile: Profile = {
    id: profile.id,
    role: (profile.role as Role) || "prof",
    firstName: profile.firstName || "Claire",
    lastName: profile.lastName || "Dupont",
    avatarUrl: profile.avatarUrl || null,
    createdAt: profile.createdAt || "",
    updatedAt: profile.updatedAt || "",
    email: profile.email || "prof@ecole-ai.dz",
  };

  const [meetingsRes, sessionsRes] = await Promise.all([
    fetchUserMeetingsAction(),
    fetchTeacherLiveSessionsAction(),
  ]);

  let subjects: SubjectItem[] = [];
  if (!profile.id.startsWith("d0000000")) {
    try {
      const ts = await gatewayFetch<any[]>(
        `/scolarite/teacher-subjects?teacherId=${encodeURIComponent(profile.id)}`,
        { token }
      );
      subjects = (ts || [])
        .filter((t) => t.subject)
        .map((t) => ({
          id: t.subject.id,
          name: t.subject.name,
          classGroupId: t.subject.levelCode || "",
          isMandatory: true,
          createdAt: "",
          className: t.subject.levelCode || "Groupe",
        }));
    } catch {
      // fallback
    }
  }

  const effectiveSubjects =
    subjects.length > 0
      ? subjects
      : MOCK_ALL_SUBJECTS_LIST.filter((s) => s.teacherId === "d0000000-0000-0000-0000-000000000003");

  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-navy/50">Chargement du planning...</div>}>
      <ProfPlanningClientView
        teacher={teacherProfile}
        assignedSubjects={effectiveSubjects}
        initialSessions={sessionsRes.data}
        initialMeetings={meetingsRes.data.length > 0 ? meetingsRes.data : MOCK_MEETINGS}
      />
    </Suspense>
  );
}
