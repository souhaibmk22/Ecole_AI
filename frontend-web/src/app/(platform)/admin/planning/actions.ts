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
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  const cls = formData.classId
    ? MOCK_CLASSES_LIST.find((c) => c.id === formData.classId)
    : null;

  const newMeeting: AdminMeeting = {
    id: `meet-${Date.now()}`,
    title: formData.title.trim(),
    description: formData.description?.trim() || null,
    createdBy: profile.id,
    targetAudience: formData.targetAudience,
    classGroupId: formData.classId || null,
    roomName: `meeting-${crypto.randomUUID().toLowerCase()}`,
    startTime: formData.startTime,
    endTime: formData.endTime || null,
    status: "SCHEDULED",
    replayUrl: null,
    isReplayPublic: true,
    createdAt: new Date().toISOString(),
    creator: profile as any,
    class: cls ? ({ id: cls.id, name: cls.name } as any) : null,
  };

  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, data: newMeeting, error: undefined as string | undefined };
}

export async function fetchAdminMeetingsAction(): Promise<{
  success: boolean;
  data: AdminMeeting[];
  error?: string;
}> {
  return { success: true, data: MOCK_MEETINGS };
}

export async function fetchUserMeetingsAction(): Promise<{
  success: boolean;
  data: AdminMeeting[];
  error?: string;
}> {
  return { success: true, data: MOCK_MEETINGS };
}

export async function updateAdminMeetingStatusAction(
  _meetingId: string,
  _status: "SCHEDULED" | "LIVE" | "ENDED"
) {
  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function deleteAdminMeetingAction(_meetingId: string) {
  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function updateMeetingReplayUrlAction(
  _meetingId: string,
  _replayUrl: string,
  _isReplayPublic: boolean = true
) {
  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, error: undefined as string | undefined };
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
  const existing =
    MOCK_MEETINGS.find((m) => m.id === formData.meetingId) || MOCK_MEETINGS[0];

  const updated: AdminMeeting = {
    ...existing,
    id: formData.meetingId,
    title: formData.title.trim(),
    description: formData.description?.trim() || null,
    targetAudience: formData.targetAudience,
    classGroupId: formData.classId || null,
    startTime: formData.startTime,
    endTime: formData.endTime || null,
  };

  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, data: updated, error: undefined as string | undefined };
}

export async function toggleLiveSessionReplayVisibilityAction(
  _sessionId: string,
  isPublic: boolean
) {
  revalidatePath("/admin/planning");
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  return { success: true, isPublic, error: undefined as string | undefined };
}

export async function toggleMeetingReplayVisibilityAction(
  _meetingId: string,
  isPublic: boolean
) {
  revalidatePath("/admin/planning");
  revalidatePath("/parent/planning");
  revalidatePath("/prof/planning");
  return { success: true, isPublic, error: undefined as string | undefined };
}
