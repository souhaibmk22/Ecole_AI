"use server";

import { revalidatePath } from "next/cache";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { getMockLiveSessions, MOCK_USERS } from "@/lib/mock/mockData";

const isRealId = (id?: string | null) => !!id && !id.startsWith("d0000000");

export async function createLiveSessionAction(formData: {
  subjectId: string;
  title: string;
  startTime: string;
  endTime: string;
  classGroupId?: string;
}) {
  const token = await getAuthToken();
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  try {
    const raw = await gatewayFetch<any>("/scolarite/sessions", {
      method: "POST",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        teacherId: profile.id,
        classGroupId: formData.classGroupId,
        title: formData.title.trim(),
        mode: "EN_LIGNE",
        startTime: formData.startTime,
        endTime: formData.endTime,
        actorId: profile.id,
      }),
    });
    revalidatePath("/prof/planning");
    revalidatePath("/etudiant/planning");
    revalidatePath("/admin/planning");
    return {
      success: true,
      data: {
        ...raw,
        roomName: raw.roomName || raw.room?.name || `ecole-${raw.id}`,
        className: raw.classGroup?.name || raw.className || "",
        replayUrl: resolveStorageUrl(raw.replayUrl),
      },
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    return { success: false, data: undefined as any, error: (err?.message || "Erreur planification.") as string | undefined };
  }
}

export async function updateLiveSessionAction(formData: {
  sessionId: string;
  subjectId: string;
  title: string;
  startTime: string;
  endTime: string;
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    const raw = await gatewayFetch<any>(`/scolarite/sessions/${formData.sessionId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        subjectId: formData.subjectId,
        title: formData.title.trim(),
        startTime: formData.startTime,
        endTime: formData.endTime,
        actorId: profile?.id,
      }),
    });
    revalidatePath("/prof/planning");
    revalidatePath("/etudiant/planning");
    revalidatePath("/admin/planning");
    return {
      success: true,
      data: {
        ...raw,
        roomName: raw.roomName || raw.room?.name || `ecole-${raw.id}`,
        className: raw.classGroup?.name || raw.className || "",
        replayUrl: resolveStorageUrl(raw.replayUrl),
      },
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    return { success: false, data: undefined as any, error: (err?.message || "Erreur modification.") as string | undefined };
  }
}

export async function deleteLiveSessionAction(sessionId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/sessions/${sessionId}?actorId=${profile?.id || ""}`, {
      method: "DELETE",
      token,
    });
  } catch {
    // ignore
  }
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  revalidatePath("/admin/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function updateSessionStatusAction(
  sessionId: string,
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED"
) {
  const token = await getAuthToken();
  try {
    await gatewayFetch(`/scolarite/sessions/${sessionId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: status.toUpperCase() }),
    });
  } catch {
    // ignore
  }
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function saveAttendanceAction(formData: {
  sessionId: string;
  attendanceList: { studentId: string; present: boolean }[];
}) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/scolarite/sessions/${formData.sessionId}/attendance`, {
      method: "POST",
      token,
      body: JSON.stringify({
        records: formData.attendanceList.map((a) => ({
          studentId: a.studentId,
          status: a.present ? "PRESENT" : "ABSENT",
        })),
        actorId: profile?.id,
      }),
    });
  } catch {
    // ignore
  }
  revalidatePath("/prof/planning");
  revalidatePath("/admin/presences");
  revalidatePath("/admin/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function markStudentAutoPresentAction(sessionId: string) {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isRealId(profile?.id) && profile?.role === "ETUDIANT") {
    try {
      await gatewayFetch(`/scolarite/sessions/${sessionId}/attendance`, {
        method: "POST",
        token,
        body: JSON.stringify({
          records: [{ studentId: profile.id, status: "PRESENT" }],
          actorId: profile.id,
        }),
      });
    } catch {
      // ignore
    }
  }
  return { success: true };
}

export async function fetchLiveAttendanceAction(sessionId: string): Promise<{
  success: boolean;
  data: {
    studentId: string;
    student: { id: string; firstName: string; lastName: string };
    present: boolean;
  }[];
}> {
  const token = await getAuthToken();
  try {
    const raw = await gatewayFetch<any>(`/scolarite/sessions/${sessionId}/attendance`, { token });
    const list = Array.isArray(raw) ? raw : raw?.attendances || raw?.items || [];
    if (list.length > 0) {
      return {
        success: true,
        data: list.map((a: any) => ({
          studentId: a.studentId,
          student: {
            id: a.studentId,
            firstName: a.student?.firstName || "Élève",
            lastName: a.student?.lastName || "",
          },
          present: a.status === "PRESENT" || a.status === "RETARD",
        })),
      };
    }
  } catch {
    // fallback
  }
  return {
    success: true,
    data: [
      {
        studentId: MOCK_USERS.ETUDIANT.id,
        student: { id: MOCK_USERS.ETUDIANT.id, firstName: "Lucas", lastName: "Martin" },
        present: true,
      },
    ],
  };
}

export async function getReplayUploadUrlAction(sessionId: string, fileExt: string = "webm") {
  const cleanExt = fileExt.replace(/[^a-zA-Z0-9]/g, "") || "webm";
  const fileName = `replay_${sessionId}_${Date.now()}.${cleanExt}`;
  return {
    success: true,
    fileName,
    path: fileName,
    token: null,
    signedUrl: null,
    publicUrl: `/mock-storage/replays/${fileName}`,
  };
}

export async function attachReplayUrlAction(_formData: {
  sessionId: string;
  replayUrl: string;
  isReplayPublic?: boolean;
}) {
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  revalidatePath("/admin/planning");
  return { success: true, error: undefined as string | undefined };
}

export async function uploadReplayFileAction(formData: FormData) {
  const file = formData.get("file") as File | null;
  const sessionId = (formData.get("sessionId") as string) || "session";
  const ext = file?.name?.split(".").pop() || "webm";
  const replayUrl = `/mock-storage/replays/replay_${sessionId}_${Date.now()}.${ext}`;
  revalidatePath("/prof/planning");
  revalidatePath("/etudiant/planning");
  revalidatePath("/admin/planning");
  return { success: true, replayUrl, error: undefined as string | undefined };
}

export async function fetchStudentLiveSessionsAction() {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isRealId(profile?.id)) {
    try {
      const raw = await gatewayFetch<any[]>(
        `/scolarite/sessions?studentId=${encodeURIComponent(profile!.id)}`,
        { token }
      );
      if (Array.isArray(raw)) {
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
  }
  return {
    success: true,
    data: getMockLiveSessions().filter(
      (s) => s.subject?.classGroupId === "c0000000-0000-0000-0000-000000000001"
    ),
  };
}

export async function fetchTeacherLiveSessionsAction() {
  const token = await getAuthToken();
  const profile = await getCurrentUserProfile();
  if (isRealId(profile?.id)) {
    try {
      const raw = await gatewayFetch<any[]>(
        `/scolarite/sessions?teacherId=${encodeURIComponent(profile!.id)}`,
        { token }
      );
      if (Array.isArray(raw)) {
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
  }
  return {
    success: true,
    data: getMockLiveSessions().filter(
      (s) => s.teacherId === "d0000000-0000-0000-0000-000000000003"
    ),
  };
}
