"use server";

import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export interface SubjectGradeSummary {
  subjectId: string;
  subjectName: string;
  average: number;
  evaluationsCount: number;
  grades: {
    assignmentId: string;
    title: string;
    grade: number;
    maxPoints: number;
    gradedAt: string;
    feedback: string | null;
    teacherName: string;
  }[];
}

export interface StudentGradesReport {
  overallAverage: number | null;
  totalEvaluations: number;
  highestGrade: number | null;
  lowestGrade: number | null;
  subjectsSummary: SubjectGradeSummary[];
}

const MOCK_GRADES_REPORT: StudentGradesReport = {
  overallAverage: 17.5,
  totalEvaluations: 4,
  highestGrade: 18,
  lowestGrade: 16.5,
  subjectsSummary: [
    {
      subjectId: "s-001",
      subjectName: "Mathématiques",
      average: 17.5,
      evaluationsCount: 2,
      grades: [
        {
          assignmentId: "asg-001",
          title: "Devoir Maison n°4 : Théorème de Pythagore & Équations",
          grade: 18,
          maxPoints: 20,
          gradedAt: new Date(Date.now() - 3600 * 24 * 3 * 1000).toISOString(),
          feedback: "Excellente rigueur dans la démonstration géométrique.",
          teacherName: "Amine Boudjemaa",
        },
        {
          assignmentId: "asg-010",
          title: "Contrôle en classe : Fractions & Calcul Littéral",
          grade: 17,
          maxPoints: 20,
          gradedAt: new Date(Date.now() - 3600 * 24 * 10 * 1000).toISOString(),
          feedback: "Très bon travail.",
          teacherName: "Amine Boudjemaa",
        },
      ],
    },
  ],
};

export async function fetchStudentGradesSummaryAction(): Promise<{
  success: boolean;
  error?: string;
  data?: StudentGradesReport;
}> {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();

  if (profile && !profile.id.startsWith("d0000000")) {
    try {
      const res = await gatewayFetch<any>(
        `/pedagogie/students/${encodeURIComponent(profile.id)}/grades`,
        { token, timeoutMs: 3000 }
      );
      if (res) {
        if (res.accessGranted === false) {
          return {
            success: true,
            data: {
              overallAverage: null,
              totalEvaluations: 0,
              highestGrade: null,
              lowestGrade: null,
              subjectsSummary: [],
            },
          };
        }

        const submissions: any[] = Array.isArray(res.submissions) ? res.submissions : [];
        const bySubMap = new Map<string, SubjectGradeSummary>();
        const normalizedScores: number[] = [];

        for (const s of submissions) {
          const max = Number(s.assignment?.maxPoints) || 20;
          const grade = Number(s.grade ?? 0);
          normalizedScores.push((grade / max) * 20);
          const subId = s.assignment?.subjectId || s.assignment?.subject?.id || "sub";
          const subName = s.assignment?.subject?.name || "Matière";
          const teacher = s.assignment?.teacher;
          const teacherName = teacher
            ? `${teacher.firstName || ""} ${teacher.lastName || ""}`.trim()
            : "Enseignant";

          const cur: SubjectGradeSummary = bySubMap.get(subId) || {
            subjectId: subId,
            subjectName: subName,
            average: 0,
            evaluationsCount: 0,
            grades: [],
          };
          cur.grades.push({
            assignmentId: s.assignmentId,
            title: s.assignment?.title || "Évaluation",
            grade,
            maxPoints: max,
            gradedAt: s.gradedAt || s.submittedAt || new Date().toISOString(),
            feedback: s.feedback || null,
            teacherName,
          });
          cur.evaluationsCount = cur.grades.length;
          bySubMap.set(subId, cur);
        }

        const subjectsSummary = Array.from(bySubMap.values()).map((entry) => {
          const avg20 =
            entry.grades.reduce((acc, g) => acc + (g.grade / (g.maxPoints || 20)) * 20, 0) /
            (entry.grades.length || 1);
          return {
            ...entry,
            average: Number(avg20.toFixed(2)),
          };
        });

        return {
          success: true,
          data: {
            overallAverage: res.overallAverage20 ?? null,
            totalEvaluations: res.gradedCount ?? submissions.length,
            highestGrade:
              normalizedScores.length > 0
                ? Number(Math.max(...normalizedScores).toFixed(2))
                : null,
            lowestGrade:
              normalizedScores.length > 0
                ? Number(Math.min(...normalizedScores).toFixed(2))
                : null,
            subjectsSummary,
          },
        };
      }
    } catch {
      // Repli local
    }
  }

  return { success: true, data: MOCK_GRADES_REPORT };
}
