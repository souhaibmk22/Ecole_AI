import AdminPlanningClientView from "./AdminPlanningClientView";
import { ClassItem, LiveSession, Profile, SubjectItem } from "@/lib/types";
import { fetchAdminMeetingsAction } from "./actions";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import {
  getMockLiveSessions,
  MOCK_CLASSES_LIST,
  MOCK_TEACHERS_LIST,
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_MEETINGS,
  MOCK_USERS,
} from "@/lib/mock/mockData";

export default async function AdminPlanningPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  const token = await getAuthToken();

  let sessions: LiveSession[] = [];
  let classes: ClassItem[] = [];
  let allSubjects: SubjectItem[] = [];
  let allTeachers: Profile[] = [];
  let availabilities: any[] = [];

  try {
    const [rawSessions, rawClasses, rawSubjects, rawTeachers, rawAvailabilities] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/sessions", { token }),
      gatewayFetch<any[]>("/scolarite/classes", { token }),
      gatewayFetch<any[]>("/catalogue/subjects", { token }),
      gatewayFetch<Profile[]>("/users?role=PROF", { token }),
      gatewayFetch<any[]>("/scolarite/availabilities", { token }).catch(() => []),
    ]);
    if (Array.isArray(rawAvailabilities)) {
      availabilities = rawAvailabilities;
    }

    if (Array.isArray(rawClasses) && rawClasses.length > 0) {
      classes = rawClasses.map((c) => ({
        ...c,
        level: c.level?.labelFr || c.levelCode || "",
        cycle: c.level?.cycle || c.trainingType || "",
      }));
    }
    if (Array.isArray(rawSubjects) && rawSubjects.length > 0) {
      allSubjects = rawSubjects.map((s) => {
        const matched = rawClasses?.find((c) => c.levelCode === s.levelCode) || rawClasses?.[0];
        return {
          ...s,
          classGroupId: matched?.id || s.levelCode || "",
          className: matched?.name || s.level?.labelFr || s.levelCode || "Groupe",
          isMandatory: s.isMandatory !== false,
        };
      });
    }
    if (Array.isArray(rawTeachers) && rawTeachers.length > 0) {
      allTeachers = rawTeachers;
    }
    if (Array.isArray(rawSessions) && rawSessions.length > 0) {
      sessions = rawSessions.map((s) => ({
        ...s,
        roomName: s.roomName || `ecole-ai-${s.id}`,
        replayUrl: s.replayUrl ? resolveStorageUrl(s.replayUrl) : null,
        className: s.classGroup?.name || s.subject?.level?.labelFr || s.room?.name || "Classe",
        subject: s.subject
          ? {
              ...s.subject,
              classGroupId: s.classGroupId || s.classGroup?.id || s.subject.levelCode || "",
              className: s.classGroup?.name || s.subject.level?.labelFr || "Classe",
              isMandatory: s.subject.isMandatory !== false,
            }
          : null,
      }));
    }
  } catch {
    // Repli local
  }

  const meetingsRes = await fetchAdminMeetingsAction();
  const effectiveMeetings =
    meetingsRes.success && meetingsRes.data && meetingsRes.data.length > 0
      ? meetingsRes.data
      : MOCK_MEETINGS;

  return (
    <AdminPlanningClientView
      admin={
        {
          id: profile.id,
          firstName: profile.firstName || "Nadia",
          lastName: profile.lastName || "Khelifi",
          role: profile.role || "ADMIN",
          createdAt: "",
          updatedAt: "",
          avatarUrl: profile.avatarUrl || null,
          email: profile.email || "admin@ecole-ai.dz",
        } as Profile
      }
      initialSessions={sessions.length > 0 ? sessions : getMockLiveSessions()}
      initialMeetings={effectiveMeetings}
      initialAvailabilities={availabilities}
      classes={classes.length > 0 ? classes : MOCK_CLASSES_LIST}
      allSubjects={allSubjects.length > 0 ? allSubjects : MOCK_ALL_SUBJECTS_LIST}
      allTeachers={allTeachers.length > 0 ? allTeachers : MOCK_TEACHERS_LIST}
    />
  );
}
