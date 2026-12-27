"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { getMockCourseMaterials, MOCK_ALL_SUBJECTS_LIST } from "@/lib/mock/mockData";

export async function fetchStudentMaterialsAction() {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();

  if (profile && !profile.id.startsWith("d0000000")) {
    try {
      const res = await gatewayFetch<any>(
        `/pedagogie/materials?studentId=${encodeURIComponent(profile.id)}&page=1&limit=50`,
        { token }
      );
      const items = (res?.items || []).map((m: any) => ({
        ...m,
        fileUrl: resolveStorageUrl(m.fileKey || m.fileUrl),
        className: m.classGroup?.name || m.subject?.level?.labelFr || m.subject?.levelCode || m.className || "",
      }));
      const subjectsMap = new Map<string, { id: string; name: string }>();
      for (const m of items) {
        if (m.subject) subjectsMap.set(m.subject.id, { id: m.subject.id, name: m.subject.name });
      }
      return {
        success: true,
        hasClass: res?.accessGranted !== false,
        accessGranted: res?.accessGranted !== false,
        accessStatus: res?.accessStatus as string | undefined,
        reason: res?.reason as string | undefined,
        data: items,
        subjects: Array.from(subjectsMap.values()),
      };
    } catch {
      // fallback
    }
  }

  return {
    success: true,
    hasClass: true,
    accessGranted: true,
    accessStatus: undefined as string | undefined,
    reason: undefined as string | undefined,
    data: getMockCourseMaterials(),
    subjects: MOCK_ALL_SUBJECTS_LIST.filter(
      (s) => s.classGroupId === "c0000000-0000-0000-0000-000000000001"
    ).map((s) => ({ id: s.id, name: s.name })),
  };
}

export async function recordMaterialViewAction(materialId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile || profile.id.startsWith("d0000000") || !materialId) {
    return { success: false };
  }
  try {
    await gatewayFetch(`/pedagogie/materials/${encodeURIComponent(materialId)}/view`, {
      method: "POST",
      token,
      body: JSON.stringify({ studentId: profile.id }),
    });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function unlockPaidMaterialAction(materialId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile || profile.id.startsWith("d0000000")) {
    return { success: false, error: "Connectez-vous avec un compte élève réel pour débloquer cette ressource." };
  }
  try {
    await gatewayFetch(`/pedagogie/materials/${encodeURIComponent(materialId)}/unlock`, {
      method: "POST",
      token,
      body: JSON.stringify({
        studentId: profile.id,
        actorId: profile.id,
      }),
    });
    revalidatePath("/etudiant/cours");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible de débloquer cette ressource payante.") as string | undefined,
    };
  }
}
