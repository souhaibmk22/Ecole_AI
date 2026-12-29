"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export async function updateMyProfileAction(formData: {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  emergencyContact?: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) {
    return { success: false, error: "Session expirée. Veuillez vous reconnecter." };
  }
  try {
    const updated = await gatewayFetch(`/users/${encodeURIComponent(profile.id)}/profile`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        actorRole: profile.role,
        firstName: profile.role === "ETUDIANT" ? undefined : formData.firstName?.trim(),
        lastName: profile.role === "ETUDIANT" ? undefined : formData.lastName?.trim(),
        phone: formData.phone?.trim() || undefined,
        email: profile.role === "ETUDIANT" ? undefined : formData.email?.trim() || undefined,
        emergencyContact: formData.emergencyContact?.trim() || undefined,
      }),
    });
    revalidatePath("/profil");
    return { success: true, data: updated, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible de mettre à jour le profil.") as string | undefined,
    };
  }
}

export async function changeMyPasswordAction(formData: {
  currentPassword: string;
  newPassword: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (!profile) {
    return { success: false, error: "Session expirée. Veuillez vous reconnecter." };
  }
  try {
    await gatewayFetch("/auth/change-password", {
      method: "POST",
      token,
      body: JSON.stringify({
        userId: profile.id,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      }),
    });
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Mot de passe actuel incorrect ou invalide.") as string | undefined,
    };
  }
}
