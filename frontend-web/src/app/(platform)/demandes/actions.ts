"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export async function createPrivateRequestAction(formData: {
  subjectName: string;
  teacherId?: string;
  objective: string;
  preferredDate: string;
  hoursCount: number;
  notes?: string;
  studentId?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) return { success: false, error: "Session expirée." };
  try {
    const created = await gatewayFetch("/scolarite/private-requests", {
      method: "POST",
      token,
      body: JSON.stringify({
        requesterId: profile.id,
        studentId: formData.studentId || profile.id,
        ...formData,
      }),
    });
    revalidatePath("/demandes");
    revalidatePath("/admin/demandes");
    return { success: true, data: created, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur envoi demande.") as string | undefined };
  }
}

export async function updatePrivateRequestStatusAction(formData: {
  id: string;
  status: "EN_ATTENTE" | "ACCEPTEE" | "REFUSEE";
  adminNote?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/private-requests/${encodeURIComponent(formData.id)}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        status: formData.status,
        adminNote: formData.adminNote,
        actorId: profile?.id,
      }),
    });
    revalidatePath("/demandes");
    revalidatePath("/admin/demandes");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur mise à jour.") as string | undefined };
  }
}

export async function createAppointmentAction(formData: {
  subject: string;
  preferredDate: string;
  message?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) return { success: false, error: "Session expirée." };
  try {
    const created = await gatewayFetch("/scolarite/appointments", {
      method: "POST",
      token,
      body: JSON.stringify({ requesterId: profile.id, ...formData }),
    });
    revalidatePath("/demandes");
    revalidatePath("/admin/demandes");
    return { success: true, data: created, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur demande de RDV.") as string | undefined };
  }
}

export async function updateAppointmentStatusAction(formData: {
  id: string;
  status: "EN_ATTENTE" | "CONFIRME" | "ANNULE";
  confirmedSlot?: string;
  adminNote?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/appointments/${encodeURIComponent(formData.id)}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        status: formData.status,
        confirmedSlot: formData.confirmedSlot,
        adminNote: formData.adminNote,
        actorId: profile?.id,
      }),
    });
    revalidatePath("/demandes");
    revalidatePath("/admin/demandes");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur mise à jour RDV.") as string | undefined };
  }
}

export async function createEvaluationAction(formData: {
  subjectId: string;
  rating: number;
  comment?: string;
  studentId?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) return { success: false, error: "Session expirée." };
  try {
    const created = await gatewayFetch("/scolarite/evaluations", {
      method: "POST",
      token,
      body: JSON.stringify({
        studentId: formData.studentId || profile.id,
        subjectId: formData.subjectId,
        rating: formData.rating,
        comment: formData.comment,
      }),
    });
    revalidatePath("/demandes");
    revalidatePath("/admin/demandes");
    return { success: true, data: created, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur évaluation.") as string | undefined };
  }
}
