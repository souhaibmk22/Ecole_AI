"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { getMockAssignments } from "@/lib/mock/mockData";

async function loadStudentAssignments(): Promise<any[]> {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (profile && !profile.id.startsWith("d0000000")) {
    try {
      const res = await gatewayFetch<any>(
        `/pedagogie/assignments?studentId=${encodeURIComponent(profile.id)}&page=1&limit=50`,
        { token }
      );
      return (res?.items || []).map((a: any) => ({
        ...a,
        attachmentUrl: resolveStorageUrl(a.attachmentKey || a.attachmentUrl),
        solutionUrl: resolveStorageUrl(a.solutionKey || a.solutionUrl),
        className: a.classGroup?.name || a.subject?.level?.labelFr || a.subject?.levelCode || a.className || "",
        mySubmission: a.mySubmission
          ? { ...a.mySubmission, fileUrl: resolveStorageUrl(a.mySubmission.fileKey || a.mySubmission.fileUrl) || "" }
          : a.submissions?.[0]
            ? { ...a.submissions[0], fileUrl: resolveStorageUrl(a.submissions[0].fileKey || a.submissions[0].fileUrl) || "" }
            : null,
      }));
    } catch {
      // fallback
    }
  }
  return getMockAssignments("ETUDIANT").map((a) => ({
    ...a,
    mySubmission: a.submissions && a.submissions.length > 0 ? a.submissions[0] : null,
  }));
}

export async function fetchStudentAssignmentsAction(options?: {
  subjectId?: string;
  status?: "to_do" | "pending" | "graded" | "all";
  limit?: number;
}) {
  let list = (await loadStudentAssignments()).map((a) => ({
    ...a,
    maxPoints: a.maxPoints || 20,
    className: a.className || "Groupe",
  }));

  if (options?.subjectId && options.subjectId !== "all") {
    list = list.filter((a) => a.subjectId === options.subjectId);
  }
  if (options?.status === "to_do") {
    list = list.filter((a) => !a.mySubmission || (!a.mySubmission.fileUrl && !a.mySubmission.isAutoGraded && a.mySubmission.grade == null));
  } else if (options?.status === "pending") {
    list = list.filter((a) => !!a.mySubmission?.fileUrl && a.mySubmission.grade == null);
  } else if (options?.status === "graded") {
    list = list.filter((a) => !!a.mySubmission && a.mySubmission.grade != null);
  }
  if (options?.limit) list = list.slice(0, options.limit);

  return { success: true, hasClass: true, data: list };
}

export async function fetchStudentGradedAssignmentsCursorAction(options?: {
  cursorSubmittedAt?: string;
  subjectId?: string;
  limit?: number;
}) {
  const res = await fetchStudentAssignmentsAction({
    subjectId: options?.subjectId,
    status: "graded",
    limit: options?.limit || 10,
  });
  return { success: true, data: res.data, hasMore: false, nextCursor: null };
}

export async function submitAssignmentAction(formData: {
  assignmentId: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  studentComment?: string;
  fileKey?: string;
  answers?: Record<string, number>;
}): Promise<{ success: boolean; error?: string; submission?: any }> {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  let submission: any = undefined;
  if (profile && !profile.id.startsWith("d0000000") && !formData.assignmentId.startsWith("asg-")) {
    try {
      submission = await gatewayFetch(`/pedagogie/assignments/${formData.assignmentId}/submit`, {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId: profile.id,
          fileKey: formData.fileKey || formData.fileUrl || undefined,
          fileName: formData.fileName || undefined,
          studentComment: formData.studentComment?.trim() || undefined,
          answers: formData.answers || undefined,
        }),
      });
    } catch (err: any) {
      return { success: false, error: (err?.message || "Erreur de remise.") as string | undefined };
    }
  }
  revalidatePath("/etudiant/devoirs");
  revalidatePath("/etudiant/notes");
  revalidatePath("/prof/devoirs");
  return { success: true, error: undefined as string | undefined, submission };
}
