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
      const [classInfo, sessions, assignmentsRes, rawSubjects, rawOffers, accessRes, teacherSubjectsRes] = await Promise.all([
        getStudentClassInfo(user.id),
        gatewayFetch<any[]>(`/scolarite/sessions?studentId=${encodeURIComponent(user.id)}`, { token, timeoutMs: 12000 }).catch(() => null),
        gatewayFetch<any>(`/pedagogie/assignments?studentId=${encodeURIComponent(user.id)}&page=1&limit=20`, { token, timeoutMs: 12000 }).catch(() => null),
        gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 12000 }).catch(() => null),
        gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 12000 }).catch(() => []),
        gatewayFetch<any>(`/enrollments/student/${encodeURIComponent(user.id)}/access`, { token, timeoutMs: 15000 }).catch(() => null),
        gatewayFetch<any[]>("/scolarite/teacher-subjects", { token, timeoutMs: 12000 }).catch(() => []),
      ]);
      // Construire offerSummary depuis accessRes (évite un double appel réseau vers Render)
      if (accessRes && typeof accessRes === "object") {
        const activeOffers = (Array.isArray(accessRes.enrollments) ? accessRes.enrollments : []).flatMap((enr: any) =>
          (enr.items || []).map((it: any) => ({
            enrollmentId: enr.id,
            reference: enr.reference,
            title: it.offer?.title || "Offre",
            sessionsCount: Number(it.offer?.sessionsCount || 0) * Number(it.quantity || 1),
            status: it.accessStatus || enr.accessStatus,
          }))
        );
        offerSummary = {
          studentId: accessRes.studentId || user.id,
          accessGranted: Boolean(accessRes.accessGranted),
          accessStatus: accessRes.accessStatus || "NON_VALIDE_NON_AUTORISE",
          canStudentViewFinance: accessRes.canStudentViewFinance !== false,
          reason: accessRes.reason,
          sessionsTotal: accessRes.sessionsTotal ?? 0,
          sessionsAttended: accessRes.sessionsAttended ?? 0,
          sessionsRemaining: accessRes.sessionsRemaining ?? 0,
          totalAmountDa: accessRes.totalAmountDa ?? 0,
          paidDa: accessRes.paidDa ?? 0,
          remainingDa: accessRes.remainingDa ?? 0,
          activeOffers,
        };
      } else {
        offerSummary = await fetchStudentOfferSummaryAction(user.id).catch(() => null);
      }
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

      if (Array.isArray(rawSubjects) && rawSubjects.length > 0 && (accessRes || offerSummary)) {
        const authorizedIds: string[] = Array.isArray(accessRes?.authorizedSubjectIds)
          ? accessRes.authorizedSubjectIds
          : [];
        const isGranted = accessRes?.accessGranted ?? offerSummary?.accessGranted ?? false;

        // Niveau de l'élève : profil -> niveau des matières autorisées -> classe
        const authSubjects = rawSubjects.filter((s) => authorizedIds.includes(s.id));
        const levelFromAuth = authSubjects[0]?.levelCode ? String(authSubjects[0].levelCode).toUpperCase() : "";
        const levelFromClass =
          (classInfo.className || "").match(/\b(1AP|2AP|3AP|4AP|5AP|1AM|2AM|3AM|4AM|1AS|2AS|3AS|ADULTE)\b/i)?.[1]?.toUpperCase() || "";
        const effectiveLevel = (user.user_metadata?.levelCode || levelFromAuth || levelFromClass || "").toUpperCase();

        // Matières du même niveau + matières explicitement autorisées
        const sameLevel = effectiveLevel
          ? rawSubjects.filter((s) => String(s.levelCode || "").toUpperCase() === effectiveLevel)
          : [];
        const mergedMap = new Map<string, any>();
        for (const s of [...authSubjects, ...sameLevel]) {
          mergedMap.set(s.id, s);
        }

        const teacherBySubject = new Map<string, any>();
        for (const ts of Array.isArray(teacherSubjectsRes) ? teacherSubjectsRes : []) {
          if (ts?.subjectId && ts?.teacher) {
            teacherBySubject.set(ts.subjectId, ts.teacher);
          }
        }

        const mergedList = Array.from(mergedMap.values()).map((s) => {
          const isUnlocked = isGranted && authorizedIds.includes(s.id);
          return {
            id: s.id,
            name: s.name,
            levelCode: s.levelCode || null,
            isMandatory: s.isMandatory !== false,
            isLocked: !isUnlocked,
            teacher: teacherBySubject.get(s.id) || null,
            teacherSubjects: [],
          };
        });

        // Autorisées d'abord, puis verrouillées (même classe / niveau)
        mergedList.sort((a, b) => Number(a.isLocked) - Number(b.isLocked));
        classSubjects = mergedList;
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
