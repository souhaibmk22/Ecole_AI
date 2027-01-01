"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export async function fetchMyAvailabilitiesAction() {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) return { success: true, data: [] as any[] };
  try {
    const qs =
      profile.role === "PROF" ? `?teacherId=${encodeURIComponent(profile.id)}` : "";
    const data = await gatewayFetch<any[]>(`/scolarite/availabilities${qs}`, {
      token,
      timeoutMs: 3000,
    });
    return { success: true, data: Array.isArray(data) ? data : [] };
  } catch {
    return { success: true, data: [] as any[] };
  }
}

export async function createAvailabilityAction(formData: {
  dayOfWeek: number;
  specificDate?: string;
  startTime: string;
  endTime: string;
  mode?: string;
  note?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) return { success: false, error: "Non connecté." };
  try {
    const created = await gatewayFetch<any>("/scolarite/availabilities", {
      method: "POST",
      token,
      body: JSON.stringify({
        teacherId: profile.id,
        dayOfWeek: Number(formData.dayOfWeek),
        specificDate: formData.specificDate || undefined,
        startTime: formData.startTime,
        endTime: formData.endTime,
        mode: formData.mode || "PRESENTIEL",
        note: formData.note?.trim() || undefined,
      }),
    });
    revalidatePath("/prof/disponibilites");
    return { success: true, data: created, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Erreur lors de l'ajout du créneau.") as string | undefined,
    };
  }
}

export async function deleteAvailabilityAction(id: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(
      `/scolarite/availabilities/${encodeURIComponent(id)}?actorId=${encodeURIComponent(profile?.id || "")}`,
      { method: "DELETE", token }
    );
    revalidatePath("/prof/disponibilites");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur suppression." };
  }
}
