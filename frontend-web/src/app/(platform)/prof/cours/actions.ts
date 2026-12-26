"use server";

import { revalidatePath } from "next/cache";
import { CourseMaterial, MaterialType } from "@/lib/types";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS, MOCK_ALL_SUBJECTS_LIST, getMockCourseMaterials } from "@/lib/mock/mockData";

export async function fetchTeacherMaterialsAction() {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    const qs = new URLSearchParams({ page: "1", limit: "50" });
    if (profile?.role === "PROF" && !profile.id.startsWith("d0000000")) qs.set("authorId", profile.id);
    const res = await gatewayFetch<any>(`/pedagogie/materials?${qs.toString()}`, { token });
    const items = res?.items || [];
    if (Array.isArray(items) && items.length > 0) {
      return {
        success: true,
        data: items.map((m: any) => ({
          ...m,
          fileUrl: resolveStorageUrl(m.fileKey || m.fileUrl),
          className: m.classGroup?.name || m.subject?.level?.labelFr || m.subject?.levelCode || m.className || "",
        })) as CourseMaterial[],
      };
    }
  } catch {
    // fallback
  }
  return { success: true, data: getMockCourseMaterials() };
}

export async function createMaterialAction(formData: {
  subjectId: string;
  title: string;
  description?: string;
  materialType: MaterialType;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  externalUrl?: string;
  fileKey?: string;
}) {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  try {
    const raw = await gatewayFetch<any>("/pedagogie/materials", {
      method: "POST",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        authorId: profile.id,
        title: formData.title.trim(),
        description: formData.description?.trim(),
        materialType: formData.materialType,
        fileKey: formData.fileKey,
        fileName: formData.fileName,
        fileSize: formData.fileSize,
        externalUrl: formData.externalUrl?.trim(),
      }),
    });
    revalidatePath("/prof/cours");
    revalidatePath("/etudiant/cours");
    revalidatePath("/admin/cours");
    return {
      success: true,
      data: {
        ...raw,
        fileUrl: resolveStorageUrl(raw.fileKey || raw.fileUrl),
        className: raw.classGroup?.name || raw.subject?.level?.labelFr || raw.subject?.levelCode || "",
      } as CourseMaterial,
      error: undefined as string | undefined,
    };
  } catch {
    const sub = MOCK_ALL_SUBJECTS_LIST.find((s) => s.id === formData.subjectId);
    const created: CourseMaterial = {
      id: `mat-${Date.now()}`,
      subjectId: formData.subjectId,
      authorId: profile.id,
      title: formData.title.trim(),
      description: formData.description?.trim() || null,
      materialType: formData.materialType,
      fileUrl: formData.fileUrl || null,
      fileName: formData.fileName || null,
      fileSize: formData.fileSize || null,
      externalUrl: formData.externalUrl?.trim() || null,
      createdAt: new Date().toISOString(),
      subject: sub || null,
      className: sub?.className || "Groupe",
    };
    revalidatePath("/prof/cours");
    return { success: true, data: created, error: undefined as string | undefined };
  }
}

export async function deleteMaterialAction(materialId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/pedagogie/materials/${materialId}?actorId=${profile?.id || ""}`, {
      method: "DELETE",
      token,
    });
  } catch {
    // ignore
  }
  revalidatePath("/prof/cours");
  revalidatePath("/etudiant/cours");
  revalidatePath("/admin/cours");
  return { success: true, error: undefined as string | undefined };
}
