"use server";

import { ParentChildInfo } from "@/lib/types";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import {
  MOCK_USERS,
  MOCK_PARENT_CHILDREN,
  getMockLiveSessions,
  getMockAssignments,
} from "@/lib/mock/mockData";

const isRealId = (id?: string | null) => !!id && !id.startsWith("d0000000");

export async function fetchParentChildrenOverviewAction(): Promise<{
  success: boolean;
  children: ParentChildInfo[];
  parentProfile?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email?: string;
  };
  error?: string;
}> {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PARENT;

  if (isRealId(profile.id)) {
    try {
      const rawChildren = await gatewayFetch<any[]>(
        `/users/parent/${encodeURIComponent(profile.id)}/children`,
        { token, timeoutMs: 3000 }
      );
      if (Array.isArray(rawChildren) && rawChildren.length > 0) {
        const enriched: ParentChildInfo[] = await Promise.all(
          rawChildren.map(async (rel: any) => {
            const st = rel.student || rel;
            let attendanceRate = 100;
            let recentAvg: number | undefined;
            try {
              const [attRes, gradesRes] = await Promise.all([
                gatewayFetch<any>(
                  `/scolarite/attendance/paginated?target=STUDENTS&studentId=${encodeURIComponent(st.id)}&page=1&limit=1`,
                  { token, timeoutMs: 2000 }
                ).catch(() => null),
                gatewayFetch<any>(
                  `/pedagogie/students/${encodeURIComponent(st.id)}/grades`,
                  { token, timeoutMs: 2000 }
                ).catch(() => null),
              ]);
              if (attRes?.stats?.presenceRate !== undefined) {
                attendanceRate = attRes.stats.presenceRate;
              }
              if (gradesRes?.overallAverage20 != null) {
                recentAvg = Number(gradesRes.overallAverage20);
              }
            } catch {
              // ignore enrichment error
            }

            return {
              id: st.id,
              firstName: st.firstName || "Élève",
              lastName: st.lastName || "",
              avatarUrl: null,
              classGroupId: st.levelCode || undefined,
              className: st.levelCode || rel.relationshipType || "Enfant rattaché",
              attendanceRate: attendanceRate,
              recentGradeAvg: recentAvg,
            };
          })
        );

        return {
          success: true,
          children: enriched,
          parentProfile: {
            id: profile.id,
            firstName: profile.firstName || null,
            lastName: profile.lastName || null,
            email: profile.email,
          },
        };
      }
    } catch {
      // Repli local
    }
  }

  return {
    success: true,
    children: MOCK_PARENT_CHILDREN,
    parentProfile: {
      id: profile.id,
      firstName: profile.firstName || null,
      lastName: profile.lastName || null,
      email: profile.email,
    },
  };
}

export async function fetchChildPlanningAndAttendanceAction(childId: string) {
  const token = await getAuthToken();
  if (isRealId(childId)) {
    try {
      const [rawSessions, rawAtt] = await Promise.all([
        gatewayFetch<any[]>(
          `/scolarite/sessions?studentId=${encodeURIComponent(childId)}`,
          { token, timeoutMs: 3000 }
        ),
        gatewayFetch<any[]>(
          `/scolarite/students/${encodeURIComponent(childId)}/attendance`,
          { token, timeoutMs: 2500 }
        ).catch(() => []),
      ]);

      if (Array.isArray(rawSessions)) {
        const attendanceMap: Record<string, { present: boolean; markedAt: string }> = {};
        for (const a of Array.isArray(rawAtt) ? rawAtt : []) {
          attendanceMap[a.sessionId] = {
            present: a.status === "PRESENT" || a.status === "RETARD",
            markedAt: a.markedAt || a.createdAt || new Date().toISOString(),
          };
        }
        const sessions = rawSessions.map((s) => ({
          ...s,
          roomName: s.roomName || s.room?.name || `ecole-${s.id}`,
          className: s.classGroup?.name || s.className || "",
          replayUrl: resolveStorageUrl(s.replayUrl),
        }));
        return {
          success: true,
          sessions,
          attendanceMap,
          className: sessions[0]?.className || "Groupe",
        };
      }
    } catch {
      // Repli local
    }
  }

  return {
    success: true,
    sessions: getMockLiveSessions(0),
    attendanceMap: {} as Record<string, { present: boolean; markedAt: string }>,
    className: "Cycle Découverte — Groupe A",
  };
}

export async function fetchChildDevoirsAction(childId: string) {
  const token = await getAuthToken();
  if (isRealId(childId)) {
    try {
      const res = await gatewayFetch<any>(
        `/pedagogie/assignments?studentId=${encodeURIComponent(childId)}&page=1&limit=50`,
        { token, timeoutMs: 3000 }
      );
      const items = res?.items || [];
      return {
        success: true,
        assignments: items.map((a: any) => {
          const mySub = a.mySubmission || a.submissions?.[0] || null;
          return {
            id: a.id,
            title: a.title,
            description: a.description,
            dueDate: a.dueDate,
            attachmentUrl: resolveStorageUrl(a.attachmentKey || a.attachmentUrl),
            attachmentName: a.attachmentName || null,
            solutionUrl: resolveStorageUrl(a.solutionKey || a.solutionUrl),
            solutionName: a.solutionName || null,
            solutionPublished: !!a.solutionPublished,
            subject_name: a.subject?.name || "Matière",
            teacherName: a.teacher
              ? `${a.teacher.firstName || ""} ${a.teacher.lastName || ""}`.trim()
              : "Enseignant",
            submission: mySub
              ? { ...mySub, fileUrl: resolveStorageUrl(mySub.fileKey || mySub.fileUrl) || "" }
              : null,
          };
        }),
      };
    } catch {
      // Repli local
    }
  }

  const mockAsg = getMockAssignments("ETUDIANT").map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    dueDate: a.dueDate,
    attachmentUrl: a.attachmentUrl || null,
    attachmentName: a.attachmentName || null,
    solutionUrl: a.solutionUrl || null,
    solutionName: a.solutionName || null,
    solutionPublished: !!a.solutionPublished,
    subject_name: a.subject?.name || "Matière",
    teacherName: a.teacher ? `${a.teacher.firstName} ${a.teacher.lastName}` : "Professeur",
    submission: (a.submissions && a.submissions[0]) || null,
  }));
  return { success: true, assignments: mockAsg };
}

export async function fetchChildNotesAction(childId: string) {
  const token = await getAuthToken();
  if (isRealId(childId)) {
    try {
      const res = await gatewayFetch<any>(
        `/pedagogie/students/${encodeURIComponent(childId)}/grades`,
        { token, timeoutMs: 3000 }
      );
      if (res && Array.isArray(res.submissions)) {
        const map = new Map<
          string,
          { subjectId: string; subject_name: string; grades: any[] }
        >();
        for (const s of res.submissions) {
          const subId = s.assignment?.subjectId || "sub";
          const subName = s.assignment?.subject?.name || "Matière";
          const entry: { subjectId: string; subject_name: string; grades: any[] } = map.get(subId) || {
            subjectId: subId,
            subject_name: subName,
            grades: [],
          };
          entry.grades.push({
            id: s.id,
            title: s.assignment?.title || "Évaluation",
            grade: Number(s.grade ?? 0),
            feedback: s.feedback || "",
            date: s.gradedAt || s.submittedAt || new Date().toISOString(),
          });
          map.set(subId, entry);
        }

        const subjects = Array.from(map.values()).map((entry) => {
          const avg =
            entry.grades.reduce((acc, g) => acc + g.grade, 0) / (entry.grades.length || 1);
          return {
            subjectId: entry.subjectId,
            subject_name: entry.subject_name,
            average: Number(avg.toFixed(2)),
            grades: entry.grades,
          };
        });

        return {
          success: true,
          subjects,
          generalAverage: res.overallAverage20 ?? 0,
          totalGradesCount: res.gradedCount ?? res.submissions.length,
        };
      }
    } catch {
      // Repli local
    }
  }

  const mockSubjects = [
    {
      subjectId: "s-001",
      subject_name: "Mathématiques",
      average: 17.5,
      grades: [
        {
          id: "g-1",
          title: "DM4 Théorème de Pythagore",
          grade: 18,
          feedback: "Excellente démonstration géométrique",
          date: new Date(Date.now() - 3600 * 24 * 3 * 1000).toISOString(),
        },
        {
          id: "g-2",
          title: "Contrôle Fractions & Équations",
          grade: 17,
          feedback: "Calculs rigoureux",
          date: new Date(Date.now() - 3600 * 24 * 10 * 1000).toISOString(),
        },
      ],
    },
  ];

  return {
    success: true,
    subjects: mockSubjects,
    generalAverage: 17.5,
    totalGradesCount: 2,
  };
}

export async function fetchChildEvaluationReportsAction(childId: string) {
  const token = await getAuthToken();
  if (!isRealId(childId)) return { success: true, reports: [] as any[] };
  try {
    const reports = await gatewayFetch<any[]>(
      `/pedagogie/students/${encodeURIComponent(childId)}/reports`,
      { token, timeoutMs: 3500 }
    );
    return {
      success: true,
      reports: Array.isArray(reports) ? reports : [],
    };
  } catch {
    return { success: false, reports: [] as any[] };
  }
}

export async function fetchStudentOfferSummaryAction(studentId: string) {
  const token = await getAuthToken();
  if (!isRealId(studentId)) {
    return null;
  }
  try {
    const res = await gatewayFetch<any>(
      `/enrollments/student/${encodeURIComponent(studentId)}/access`,
      { token, timeoutMs: 3000 }
    );
    if (!res) return null;

    const enrollments: any[] = res.enrollments || [];
    const activeOffers = enrollments.flatMap((enr) =>
      (enr.items || []).map((it: any) => ({
        enrollmentId: enr.id,
        reference: enr.reference,
        title: it.offer?.title || "Formation",
        sessionsCount: it.offer?.sessionsCount || 0,
        status: enr.accessStatus,
      }))
    );

    return {
      studentId,
      accessGranted: Boolean(res.accessGranted),
      accessStatus: res.accessStatus || "NON_VALIDE_NON_AUTORISE",
      canStudentViewFinance: res.canStudentViewFinance !== false,
      reason: res.reason,
      sessionsTotal: res.sessionsTotal ?? 0,
      sessionsAttended: res.sessionsAttended ?? 0,
      sessionsRemaining: res.sessionsRemaining ?? 0,
      totalAmountDa: res.totalAmountDa ?? 0,
      paidDa: res.paidDa ?? 0,
      remainingDa: res.remainingDa ?? 0,
      activeOffers,
    };
  } catch {
    return null;
  }
}
