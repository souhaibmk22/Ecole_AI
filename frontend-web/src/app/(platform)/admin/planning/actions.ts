"use server";

import { revalidatePath } from "next/cache";
import { AdminMeeting, MeetingTargetAudience } from "@/lib/types";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import {
  MOCK_MEETINGS,
  MOCK_CLASSES_LIST,
  MOCK_USERS,
  getMockLiveSessions,
} from "@/lib/mock/mockData";

export async function createLiveSessionByAdminAction(formData: {
  subjectId: string;
  teacherId: string;
  title: string;
  startTime: string;
  endTime: string;
  classGroupId?: string;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    const raw = await gatewayFetch<any>("/scolarite/sessions", {
      method: "POST",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        teacherId: formData.teacherId,
        classGroupId: formData.classGroupId,
        title: formData.title.trim(),
        mode: "EN_LIGNE",
        startTime: formData.startTime,
        endTime: formData.endTime,
        actorId: actor?.id,
      }),
    });
    const session = {
      ...raw,
      roomName: raw.roomName || raw.room?.name || `ecole-${raw.id}`,
      className: raw.classGroup?.name || raw.className || "",
      replayUrl: resolveStorageUrl(raw.replayUrl),
    };
    revalidatePath("/admin/planning");
    revalidatePath("/prof/planning");
    revalidatePath("/etudiant/planning");
    return { success: true, data: session, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      data: undefined as any,
      error: (err?.message || "Erreur lors de la création de la séance.") as string | undefined,
    };
  }
}

export async function updateLiveSessionByAdminAction(formData: {
  sessionId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  startTime: string;
  endTime: string;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    const raw = await gatewayFetch<any>(`/scolarite/sessions/${formData.sessionId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        teacherId: formData.teacherId,
        title: formData.title.trim(),
        startTime: formData.startTime,
        endTime: formData.endTime,
        actorId: actor?.id,
      }),
    });
    const session = {
      ...raw,
      roomName: raw.roomName || raw.room?.name || `ecole-${raw.id}`,
      className: raw.classGroup?.name || raw.className || "",
      replayUrl: resolveStorageUrl(raw.replayUrl),
    };
    revalidatePath("/admin/planning");
    revalidatePath("/prof/planning");
    revalidatePath("/etudiant/planning");
    return { success: true, data: session, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      data: undefined as any,
      error: (err?.message || "Erreur modification séance.") as string | undefined,
    };
  }
}

export async function deleteLiveSessionAction(sessionId: string) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/sessions/${sessionId}?actorId=${actor?.id || ""}`, {
      method: "DELETE",
      token,
    });
  } catch {
    // fallback
  }
  revalidatePath("/admin/planning");
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function deleteReplayUrlAction(_sessionId: string) {
  revalidatePath("/admin/planning");
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchAdminAllLiveSessionsAction() {
  const token = await getAuthToken();
  try {
    const raw = await gatewayFetch<any[]>("/scolarite/sessions", { token });
    if (Array.isArray(raw) && raw.length > 0) {
      return {
        success: true,
        data: raw.map((s) => ({
          ...s,
          roomName: s.roomName || s.room?.name || `ecole-${s.id}`,
          className: s.classGroup?.name || s.className || "",
          replayUrl: resolveStorageUrl(s.replayUrl),
        })),
      };
    }
  } catch {
    // fallback
  }
  return { success: true, data: getMockLiveSessions() };
}

export async function createAdminMeetingAction(formData: {
  title: string;
  description?: string;
  targetAudience: MeetingTargetAudience;
  classId?: string;
  startTime: string;
  endTime?: string;
  customUserIds?: string[];
}) {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  try {
    const raw = await gatewayFetch<any>("/scolarite/meetings", {
      method: "POST",
      token,
      body: JSON.stringify({
        title: formData.title.trim(),
        description: formData.description?.trim() || undefined,
        createdBy: profile.id,
        targetAudience: formData.targetAudience,
        classGroupId: formData.classId || undefined,
        startTime: formData.startTime,
        endTime: formData.endTime || undefined,
      }),
    });
    revalidatePath("/admin/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/prof/planning");
    return { success: true, data: raw as AdminMeeting, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      data: undefined as any,
      error: (err?.message || "Erreur création réunion.") as string | undefined,
    };
  }
}

export async function fetchAdminMeetingsAction(): Promise<{
  success: boolean;
  data: AdminMeeting[];
  error?: string;
}> {
  const token = await getAuthToken();
  try {
    const raw = await gatewayFetch<AdminMeeting[]>("/scolarite/meetings", {
      token,
      timeoutMs: 2500,
    });
    return { success: true, data: Array.isArray(raw) ? raw : [] };
  } catch {
    return { success: true, data: [] };
  }
}

export async function fetchUserMeetingsAction(): Promise<{
  success: boolean;
  data: AdminMeeting[];
  error?: string;
}> {
  return fetchAdminMeetingsAction();
}

export async function updateAdminMeetingStatusAction(
  meetingId: string,
  status: "SCHEDULED" | "LIVE" | "ENDED"
) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/meetings/${encodeURIComponent(meetingId)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status, actorId: profile?.id }),
    });
    revalidatePath("/admin/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/prof/planning");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur statut réunion.") as string | undefined };
  }
}

export async function deleteAdminMeetingAction(meetingId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(
      `/scolarite/meetings/${encodeURIComponent(meetingId)}?actorId=${encodeURIComponent(profile?.id || "")}`,
      { method: "DELETE", token }
    );
    revalidatePath("/admin/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/prof/planning");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur suppression réunion.") as string | undefined };
  }
}

export async function updateMeetingReplayUrlAction(
  meetingId: string,
  replayUrl: string,
  isReplayPublic: boolean = true
) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/meetings/${encodeURIComponent(meetingId)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        replayUrl: replayUrl.trim() || null,
        isReplayPublic,
        status: replayUrl.trim() ? "ENDED" : undefined,
        actorId: profile?.id,
      }),
    });
    revalidatePath("/admin/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/prof/planning");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return { success: false, error: (err?.message || "Erreur replay réunion.") as string | undefined };
  }
}

export async function updateAdminMeetingAction(formData: {
  meetingId: string;
  title: string;
  description?: string;
  targetAudience: MeetingTargetAudience;
  classId?: string;
  startTime: string;
  endTime?: string;
  isReplayPublic?: boolean;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    const updated = await gatewayFetch<AdminMeeting>(
      `/scolarite/meetings/${encodeURIComponent(formData.meetingId)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({
          title: formData.title.trim(),
          description: formData.description?.trim() || undefined,
          targetAudience: formData.targetAudience,
          classGroupId: formData.classId || undefined,
          startTime: formData.startTime,
          endTime: formData.endTime || undefined,
          isReplayPublic: formData.isReplayPublic,
          actorId: profile?.id,
        }),
      }
    );
    revalidatePath("/admin/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/prof/planning");
    return { success: true, data: updated, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      data: undefined as any,
      error: (err?.message || "Erreur modification réunion.") as string | undefined,
    };
  }
}

export async function toggleLiveSessionReplayVisibilityAction(
  sessionId: string,
  isPublic: boolean
) {
  const token = await getAuthToken();
  await gatewayFetch(`/scolarite/sessions/${encodeURIComponent(sessionId)}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ isReplayPublic: isPublic }),
  }).catch(() => {});
  revalidatePath("/admin/planning");
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  return { success: true, isPublic, error: undefined as string | undefined };
}

export async function toggleMeetingReplayVisibilityAction(
  meetingId: string,
  isPublic: boolean
) {
  const token = await getAuthToken();
  await gatewayFetch(`/scolarite/meetings/${encodeURIComponent(meetingId)}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ isReplayPublic: isPublic }),
  }).catch(() => {});
  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, isPublic, error: undefined as string | undefined };
}

export async function fetchTeacherAvailabilitiesAction(teacherId?: string) {
  const token = await getAuthToken();
  try {
    const qs = teacherId ? `?teacherId=${encodeURIComponent(teacherId)}` : "";
    const raw = await gatewayFetch<any[]>(`/scolarite/availabilities${qs}`, {
      token,
      timeoutMs: 3000,
    });
    return { success: true, data: Array.isArray(raw) ? raw : [] };
  } catch (err: any) {
    return {
      success: false,
      data: [] as any[],
      error: err?.message || "Impossible de charger les disponibilités.",
    };
  }
}
