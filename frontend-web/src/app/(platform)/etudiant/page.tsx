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

  let studentClass: any = MOCK_STUDENT_CLASS;
  let classSubjects: any[] = MOCK_STUDENT_SUBJECTS;
  let pendingAssignmentsCount = 2;
  let upcomingLiveCount = 1;
  let offerSummary: any = null;
  let recommendedOffers: any[] = [];

  if (!user.id.startsWith("d0000000")) {
    try {
      const [classInfo, sessions, assignmentsRes, rawSubjects, summaryRes, rawOffers] = await Promise.all([
        getStudentClassInfo(user.id),
        gatewayFetch<any[]>(`/scolarite/sessions?studentId=${encodeURIComponent(user.id)}`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any>(`/pedagogie/assignments?studentId=${encodeURIComponent(user.id)}&page=1&limit=20`, { token, timeoutMs: 2500 }).catch(() => null),
        gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }).catch(() => null),
        fetchStudentOfferSummaryAction(user.id).catch(() => null),
        gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 2500 }).catch(() => []),
      ]);
      offerSummary = summaryRes;
      if (Array.isArray(rawOffers)) {
        const studentLevel = (user.user_metadata?.levelCode || "").toUpperCase();
        recommendedOffers = rawOffers
          .filter((o: any) => !studentLevel || !o.levelCode || o.levelCode.toUpperCase() === studentLevel)
          .slice(0, 3);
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
        classSubjects = rawSubjects.slice(0, 8).map((s) => ({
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
