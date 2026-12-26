"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";

export async function syncAutoChannelsAction(classGroupId?: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    const channels = await gatewayFetch<any[]>("/messages/sync-channels", {
      method: "POST",
      token,
      body: JSON.stringify({
        classGroupId: classGroupId || undefined,
        actorId: profile?.id,
      }),
    });
    revalidatePath("/admin/salons");
    revalidatePath("/admin/messages");
    revalidatePath("/prof/messages");
    revalidatePath("/etudiant/messages");
    revalidatePath("/parent/messages");
    return {
      success: true,
      data: Array.isArray(channels) ? channels : [],
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      data: [] as any[],
      error: (err?.message || "Erreur lors de la synchronisation des salons.") as string | undefined,
    };
  }
}
