"use server";

import { revalidatePath } from "next/cache";
import { Assignment } from "@/lib/types";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import {
  MOCK_USERS,
  MOCK_ASSIGNMENTS,
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_TEACHERS_LIST,
  getMockAssignments,
} from "@/lib/mock/mockData";

const isReal = (id?: string | null) => !!id && !id.startsWith("d0000000") && !id.startsWith("asg-");

export async function fetchTeacherAssignmentsAction() {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  try {
    const qs = new URLSearchParams({ page: "1", limit: "50" });
    if (profile.role === "PROF" && isReal(profile.id)) qs.set("teacherId", profile.id);
    const res = await gatewayFetch<any>(`/pedagogie/assignments?${qs.toString()}`, { token });
    const items = res?.items || [];
    if (Array.isArray(items) && items.length > 0) {
      return {
        success: true,
        data: items.map((a: any) => ({
          ...a,
          attachmentUrl: resolveStorageUrl(a.attachmentKey || a.attachmentUrl),
          solutionUrl: resolveStorageUrl(a.solutionKey || a.solutionUrl),
          className: a.classGroup?.name || a.subject?.level?.labelFr || a.subject?.levelCode || a.className || "",
        })) as Assignment[],
      };
    }
  } catch {
    // fallback
  }
  return { success: true, data: getMockAssignments(profile.role) };
}

export async function createAssignmentAction(formData: {
  subjectId: string;
  teacherId?: string;
  assignmentType?: "FILE" | "QCM" | "TRUE_FALSE";
  questions?: any[];
  title: string;
  description?: string;
  dueDate: string;
  attachmentUrl?: string;
  attachmentName?: string;
  maxPoints?: number;
}) {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  const teacherId = formData.teacherId || profile.id;
  const assignmentType = formData.assignmentType || "FILE";
  try {
    const raw = await gatewayFetch<any>("/pedagogie/assignments", {
      method: "POST",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        teacherId,
        assignmentType,
        questions: assignmentType === "FILE" ? undefined : formData.questions,
        title: formData.title.trim(),
        description: formData.description?.trim(),
        dueDate: formData.dueDate,
        attachmentKey: formData.attachmentUrl,
        attachmentName: formData.attachmentName,
        maxPoints: formData.maxPoints || 20,
      }),
    });
    revalidatePath("/admin/devoirs");
    revalidatePath("/prof/devoirs");
    revalidatePath("/etudiant/devoirs");
    return {
      success: true,
      data: {
        ...raw,
        attachmentUrl: resolveStorageUrl(raw.attachmentKey || raw.attachmentUrl),
        solutionUrl: resolveStorageUrl(raw.solutionKey || raw.solutionUrl),
        className: raw.classGroup?.name || raw.subject?.level?.labelFr || raw.subject?.levelCode || "",
      } as Assignment,
      error: undefined as string | undefined,
    };
  } catch {
    const sub = MOCK_ALL_SUBJECTS_LIST.find((s) => s.id === formData.subjectId);
    const teacher = MOCK_TEACHERS_LIST.find((t) => t.id === teacherId) || (MOCK_USERS.PROF as any);
    const created: Assignment = {
      id: `asg-${Date.now()}`,
      subjectId: formData.subjectId,
      teacherId: teacherId,
      title: formData.title.trim(),
      description: formData.description?.trim() || null,
      dueDate: formData.dueDate,
      attachmentUrl: formData.attachmentUrl || null,
      attachmentName: formData.attachmentName || null,
      maxPoints: formData.maxPoints || 20,
      createdAt: new Date().toISOString(),
      solutionPublished: false,
      subject: sub || null,
      teacher: teacher as any,
      submissionsCount: 0,
      gradedCount: 0,
      className: sub?.className || "Groupe",
    };
    revalidatePath("/prof/devoirs");
    return { success: true, data: created, error: undefined as string | undefined };
  }
}

export async function updateAssignmentAction(formData: {
  id: string;
  subjectId: string;
  teacherId?: string;
  title: string;
  description?: string;
  dueDate: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  maxPoints?: number;
}) {
  const token = await getAuthToken();
  if (isReal(formData.id)) {
    try {
      const raw = await gatewayFetch<any>(`/pedagogie/assignments/${formData.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          subjectId: formData.subjectId,
          title: formData.title.trim(),
          description: formData.description,
          dueDate: formData.dueDate,
          attachmentKey: formData.attachmentUrl,
          attachmentName: formData.attachmentName,
          maxPoints: formData.maxPoints,
        }),
      });
      revalidatePath("/prof/devoirs");
      revalidatePath("/etudiant/devoirs");
      return {
        success: true,
        data: {
          ...raw,
          attachmentUrl: resolveStorageUrl(raw.attachmentKey || raw.attachmentUrl),
          solutionUrl: resolveStorageUrl(raw.solutionKey || raw.solutionUrl),
          className: raw.classGroup?.name || raw.subject?.level?.labelFr || raw.subject?.levelCode || "",
        } as Assignment,
        error: undefined as string | undefined,
      };
    } catch (err: any) {
      return { success: false, data: undefined as any, error: (err?.message || "Erreur modification.") as string | undefined };
    }
  }

  const existing = MOCK_ASSIGNMENTS.find((a) => a.id === formData.id) || MOCK_ASSIGNMENTS[0];
  const sub = MOCK_ALL_SUBJECTS_LIST.find((s) => s.id === formData.subjectId) || existing.subject;
  const updated: Assignment = {
    ...existing,
    id: formData.id,
    subjectId: formData.subjectId,
    title: formData.title.trim(),
    description: formData.description?.trim() || null,
    dueDate: formData.dueDate,
    maxPoints: formData.maxPoints || 20,
    attachmentUrl: formData.attachmentUrl !== undefined ? formData.attachmentUrl : existing.attachmentUrl,
    attachmentName: formData.attachmentName !== undefined ? formData.attachmentName : existing.attachmentName,
    subject: sub || null,
  };
  revalidatePath("/prof/devoirs");
  return { success: true, data: updated, error: undefined as string | undefined };
}

export async function fetchAllTeachersAction() {
  const token = await getAuthToken();
  try {
    const raw = await gatewayFetch<any[]>("/users?role=PROF", { token });
    if (Array.isArray(raw) && raw.length > 0) {
      return {
        success: true,
        data: raw.map((t) => ({ id: t.id, firstName: t.firstName, lastName: t.lastName, email: t.email, role: "PROF" })),
        error: undefined as string | undefined,
      };
    }
  } catch {
    // fallback
  }
  return { success: true, data: MOCK_TEACHERS_LIST as any[], error: undefined as string | undefined };
}

export async function deleteAssignmentAction(assignmentId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isReal(assignmentId)) {
    try {
      await gatewayFetch(`/pedagogie/assignments/${assignmentId}?actorId=${profile?.id || ""}`, {
        method: "DELETE",
        token,
      });
    } catch {
      // ignore
    }
  }
  revalidatePath("/admin/devoirs");
  revalidatePath("/prof/devoirs");
  revalidatePath("/etudiant/devoirs");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchAssignmentSubmissionsAction(assignmentId: string) {
  const token = await getAuthToken();
  if (isReal(assignmentId)) {
    try {
      const subs = await gatewayFetch<any[]>(`/pedagogie/assignments/${assignmentId}/submissions`, { token });
      const mapped = (subs || []).map((s: any) => ({
        ...s,
        fileUrl: resolveStorageUrl(s.fileKey || s.fileUrl) || "",
        status: s.grade != null ? "graded" : s.status || "submitted",
      }));
      return {
        success: true,
        assignment: MOCK_ASSIGNMENTS[0],
        submissions: mapped,
        students: mapped
          .filter((s) => s.student)
          .map((s) => ({ id: s.studentId, firstName: s.student!.firstName, lastName: s.student!.lastName })),
      };
    } catch {
      // fallback
    }
  }
  const mockAssign = MOCK_ASSIGNMENTS.find((a) => a.id === assignmentId) || MOCK_ASSIGNMENTS[0];
  return {
    success: true,
    assignment: mockAssign,
    submissions: mockAssign.submissions || [],
    students: [
      { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin" },
      { id: "s-002", firstName: "Thomas", lastName: "Dubois" },
    ],
  };
}

export async function gradeSubmissionAction(formData: {
  assignmentId: string;
  studentId: string;
  grade: number;
  feedback?: string;
  submissionId?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isReal(formData.assignmentId)) {
    try {
      let submissionId = formData.submissionId;
      if (!submissionId) {
        const subs = await gatewayFetch<any[]>(`/pedagogie/assignments/${formData.assignmentId}/submissions`, { token });
        submissionId = (subs || []).find((s) => s.studentId === formData.studentId)?.id;
      }
      if (submissionId) {
        await gatewayFetch(`/pedagogie/submissions/${submissionId}/grade`, {
          method: "POST",
          token,
          body: JSON.stringify({ grade: formData.grade, feedback: formData.feedback, actorId: profile?.id }),
        });
      }
    } catch (err: any) {
      return { success: false, error: (err?.message || "Erreur notation.") as string | undefined };
    }
  }
  revalidatePath("/prof/devoirs");
  revalidatePath("/etudiant/devoirs");
  revalidatePath("/etudiant/notes");
  return { success: true, error: undefined as string | undefined };
}

export async function saveAssignmentSolutionAction(formData: {
  assignmentId: string;
  solutionUrl?: string;
  solutionName?: string;
  solutionText?: string;
  solutionPublished: boolean;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isReal(formData.assignmentId)) {
    try {
      await gatewayFetch(`/pedagogie/assignments/${formData.assignmentId}/solution`, {
        method: "POST",
        token,
        body: JSON.stringify({
          solutionKey: formData.solutionUrl,
          solutionName: formData.solutionName,
          solutionText: formData.solutionText,
          solutionPublished: formData.solutionPublished,
          actorId: profile?.id,
        }),
      });
    } catch (err: any) {
      return { success: false, error: (err?.message || "Erreur corrigé.") as string | undefined };
    }
  }
  revalidatePath("/prof/devoirs");
  revalidatePath("/etudiant/devoirs");
  revalidatePath("/admin/devoirs");
  return { success: true, error: undefined as string | undefined };
}
