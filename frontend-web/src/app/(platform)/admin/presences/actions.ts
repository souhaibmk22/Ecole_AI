"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export async function fetchPaginatedAttendanceAction(params: {
  target: "STUDENTS" | "TEACHERS";
  studentId?: string;
  teacherId?: string;
  classGroupId?: string;
  subjectId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const token = await getAuthToken();
  try {
    const qs = new URLSearchParams({
      target: params.target,
      page: String(params.page || 1),
      limit: String(params.limit || 12),
    });
    if (params.studentId) qs.set("studentId", params.studentId);
    if (params.teacherId) qs.set("teacherId", params.teacherId);
    if (params.classGroupId && params.classGroupId !== "ALL") qs.set("classGroupId", params.classGroupId);
    if (params.subjectId && params.subjectId !== "ALL") qs.set("subjectId", params.subjectId);
    if (params.status && params.status !== "ALL") qs.set("status", params.status);
    if (params.search?.trim()) qs.set("search", params.search.trim());

    const res = await gatewayFetch<any>(`/scolarite/attendance/paginated?${qs.toString()}`, {
      token,
      timeoutMs: 3500,
    });
    return {
      success: true,
      items: Array.isArray(res?.items) ? res.items : [],
      page: res?.page || 1,
      totalPages: res?.totalPages || 1,
      total: res?.total || 0,
      stats: res?.stats || null,
    };
  } catch (err: any) {
    return {
      success: false,
      items: [],
      page: 1,
      totalPages: 1,
      total: 0,
      stats: null,
      error: err?.message || "Erreur chargement historique paginé.",
    };
  }
}

export async function markTeacherPresenceAction(formData: {
  sessionId: string;
  status: "PRESENT" | "RETARD" | "ABSENT" | "EXCUSE";
  note?: string;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/sessions/${encodeURIComponent(formData.sessionId)}/teacher-presence`, {
      method: "POST",
      token,
      body: JSON.stringify({
        status: formData.status,
        note: formData.note?.trim() || undefined,
        actorId: actor?.id,
      }),
    });
    revalidatePath("/admin/presences");
    revalidatePath("/admin/planning");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible d'enregistrer la présence du professeur.") as string | undefined,
    };
  }
}

export async function saveSessionAttendanceBatchAction(formData: {
  sessionId: string;
  records: Array<{ studentId: string; status: "PRESENT" | "RETARD" | "ABSENT" | "EXCUSE"; note?: string }>;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/sessions/${encodeURIComponent(formData.sessionId)}/attendance`, {
      method: "POST",
      token,
      body: JSON.stringify({
        records: formData.records,
        actorId: actor?.id,
      }),
    });
    revalidatePath("/admin/presences");
    revalidatePath("/vie-scolaire/presences");
    revalidatePath("/admin/planning");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible d'enregistrer la feuille d'émargement.") as string | undefined,
    };
  }
}
