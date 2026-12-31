import EtudiantDashboardClientView from "./EtudiantDashboardClientView";
import { getAuthToken, getStudentClassInfo, requireAuthRole } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { fetchStudentOfferSummaryAction } from "@/app/(platform)/parent/actions";
import { MOCK_STUDENT_CLASS, MOCK_STUDENT_SUBJECTS } from "@/lib/mock/mockData";

export const metadata = {
  title: "Tableau de Bord Élève | Mon École en Live",
  description: "Espace apprenant et classe virtuelle.",
};

export default async function EtudiantDashboard() {
  const { user } = await requireAuthRole(["ETUDIANT", "SUPER_ADMIN", "DIRECTION", "ADMIN"]);
  const token = await getAuthToken();

  let studentClass: any = null;
  let classSubjects: any[] = [];
  let pendingAssignmentsCount = 0;
  let upcomingLiveCount = 0;
  let offerSummary: any = null;
  let recommendedOffers: any[] = [];

  if (!user.id.startsWith("d0000000")) {
    try {
      const [classInfo, sessions, assignmentsRes, rawSubjects, summaryRes, rawOffers, accessRes] = await Promise.all([
        getStudentClassInfo(user.id),
        gatewayFetch<any[]>(`/scolarite/sessions?studentId=${encodeURIComponent(user.id)}`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any>(`/pedagogie/assignments?studentId=${encodeURIComponent(user.id)}&page=1&limit=20`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }).catch(() => null),
        fetchStudentOfferSummaryAction(user.id).catch(() => null),
        gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 2500 }).catch(() => []),
        gatewayFetch<any>(`/enrollments/check-access/${encodeURIComponent(user.id)}`, { token, timeoutMs: 2500 }).catch(() => null),
      ]);
      offerSummary = summaryRes;
      if (Array.isArray(rawOffers)) {
        const levelFromClass = (classInfo.className || "").match(/\b(1AP|2AP|3AP|4AP|5AP|1AM|2AM|3AM|4AM|1AS|2AS|3AS|ADULTE)\b/i)?.[1] || "";
        const studentLevel = (user.user_metadata?.levelCode || levelFromClass || "").toUpperCase();
        const filtered = studentLevel
          ? rawOffers.filter((o: any) => (o.levelCode || "").toUpperCase() === studentLevel)
          : rawOffers;
        recommendedOffers = (filtered.length > 0 ? filtered : rawOffers).slice(0, 3);
      }

      if (classInfo.classId && classInfo.className) {
        studentClass = {
          id: classInfo.classId,
          name: classInfo.className,
          level: "",
          cycle: "Soutien Scolaire",
        };
      }

      if (Array.isArray(rawSubjects) && rawSubjects.length > 0) {
        const authorizedIds: string[] = Array.isArray(accessRes?.authorizedSubjectIds)
          ? accessRes.authorizedSubjectIds
          : [];
        const isGranted = accessRes?.accessGranted ?? summaryRes?.accessGranted ?? false;
        const visibleSubjects = !isGranted
          ? []
          : authorizedIds.length > 0
          ? rawSubjects.filter((s) => authorizedIds.includes(s.id))
          : rawSubjects.slice(0, 8);
        classSubjects = visibleSubjects.map((s) => ({
          id: s.id,
          name: s.name,
          isMandatory: s.isMandatory !== false,
          teacherSubjects: [],
        }));
      }

      if (Array.isArray(sessions)) {
        upcomingLiveCount = sessions.filter((s) => s.status === "SCHEDULED" || s.status === "LIVE").length;
      }

      if (assignmentsRes && Array.isArray(assignmentsRes.items)) {
        pendingAssignmentsCount = assignmentsRes.items.filter((a: any) => !a.mySubmission).length;
      }
    } catch {
      // Repli local
    }
  }

  return (
    <EtudiantDashboardClientView
      studentClass={studentClass}
      classSubjects={classSubjects}
      pendingAssignmentsCount={pendingAssignmentsCount}
      upcomingLiveCount={upcomingLiveCount}
      offerSummary={offerSummary}
      recommendedOffers={recommendedOffers}
    />
  );
}
