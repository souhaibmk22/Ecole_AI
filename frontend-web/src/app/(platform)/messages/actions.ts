"use server";

import { getAuthToken, getAuthenticatedUser, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { ChatConversation, ChatMessage, ChatMessageReaction, Profile } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { sanitizeInputText, checkMessageCompliance } from "@/lib/chatSecurity";
import {
  getMockConversations,
  getMockMessages,
  MOCK_CLASSES_LIST,
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_USERS,
} from "@/lib/mock/mockData";

const isRealId = (id?: string | null) =>
  !!id && !id.startsWith("d0000000") && !id.startsWith("conv-");

async function verifyAuth() {
  const user = await getAuthenticatedUser();
  const profile = await getCurrentUserProfile();

  if (!user || !profile) {
    return {
      user: { id: MOCK_USERS.SUPER_ADMIN.id, email: MOCK_USERS.SUPER_ADMIN.email },
      profile: MOCK_USERS.SUPER_ADMIN as Profile,
    };
  }
  return { user, profile: profile as Profile };
}

const MOCK_USER_DIRECTORY = [
  { id: "d0000000-0000-0000-0000-000000000001", firstName: "Djamel", lastName: "Benabdallah", role: "SUPER_ADMIN", avatarUrl: null, className: "Direction & Administration Scolaire" },
  { id: "d0000000-0000-0000-0000-000000000002", firstName: "Nadia", lastName: "Khelifi", role: "ADMIN", avatarUrl: null, className: "Administration & Vie Scolaire" },
  { id: "d0000000-0000-0000-0000-000000000003", firstName: "Amine", lastName: "Boudjemaa", role: "PROF", avatarUrl: null, className: "Mathématiques • 3AS BAC", isChildTeacher: true, childName: "Yanis", subject_name: "Mathématiques" },
  { id: "d0000000-0000-0000-0000-000000000004", firstName: "Yanis", lastName: "Zerrouki", role: "ETUDIANT", avatarUrl: null, className: "3AS BAC" },
  { id: "d0000000-0000-0000-0000-000000000005", firstName: "Kamel", lastName: "Zerrouki", role: "PARENT", avatarUrl: null, className: "Parent de Yanis Zerrouki" },
];

export async function fetchUserDirectoryAction(): Promise<{
  success: boolean;
  data: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
    avatarUrl: string | null;
    className?: string;
    isChildTeacher?: boolean;
    childName?: string;
    subject_name?: string;
  }[];
  error?: string;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();

  try {
    const rawUsers = await gatewayFetch<any[]>("/users", { token, timeoutMs: 2500 });
    if (Array.isArray(rawUsers) && rawUsers.length > 0) {
      return {
        success: true,
        data: rawUsers
          .filter((u) => u.id !== user.id)
          .map((u) => ({
            id: u.id,
            firstName: u.firstName || "",
            lastName: u.lastName || "",
            role: u.role,
            avatarUrl: resolveStorageUrl(u.avatarUrl),
            className:
              u.role === "SUPER_ADMIN" || u.role === "DIRECTION" || u.role === "ADMIN"
                ? "Direction & Administration"
                : u.levelCode || undefined,
          })),
      };
    }
  } catch {
    // Repli local
  }

  return {
    success: true,
    data: MOCK_USER_DIRECTORY.filter((u) => u.id !== user.id),
  };
}

export async function fetchAvailableClassesAndSubjectsAction() {
  const token = await getAuthToken();
  try {
    const [rawClasses, rawSubjects] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }),
      gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }),
    ]);
    if (Array.isArray(rawClasses) && rawClasses.length > 0) {
      return {
        success: true,
        error: undefined as string | undefined,
        classes: rawClasses.map((c) => ({
          id: c.id,
          name: c.name,
          level: c.level?.labelFr || c.levelCode || c.level || "",
          cycle: c.level?.cycle || c.cycle || "",
        })),
        subjects: (rawSubjects || []).map((s) => ({
          id: s.id,
          name: s.name,
          classGroupId: s.classGroupId || rawClasses.find((c) => c.levelCode === s.levelCode)?.id || "",
        })),
      };
    }
  } catch {
    // Repli local
  }

  return {
    success: true,
    error: undefined as string | undefined,
    classes: MOCK_CLASSES_LIST.map((c) => ({
      id: c.id,
      name: c.name,
      level: c.level,
      cycle: c.cycle,
    })),
    subjects: MOCK_ALL_SUBJECTS_LIST.map((s) => ({
      id: s.id,
      name: s.name,
      classGroupId: s.classGroupId,
    })),
  };
}

export async function fetchTotalUnreadMessagesCountAction(): Promise<{
  success: boolean;
  unreadCount: number;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();
  if (isRealId(user.id)) {
    try {
      const res = await gatewayFetch<{ unreadCount: number }>(
        `/messages/unread/${encodeURIComponent(user.id)}`,
        { token, timeoutMs: 2500 }
      );
      if (typeof res?.unreadCount === "number") {
        return { success: true, unreadCount: res.unreadCount };
      }
    } catch {
      // Repli local
    }
  }
  return { success: true, unreadCount: 1 };
}

export async function fetchUserConversationsAction(): Promise<{
  success: boolean;
  data: ChatConversation[];
  error?: string;
}> {
  const { user, profile } = await verifyAuth();
  const token = await getAuthToken();

  if (isRealId(user.id)) {
    try {
      const raw = await gatewayFetch<any[]>(
        `/messages/conversations?userId=${encodeURIComponent(user.id)}`,
        { token, timeoutMs: 3000 }
      );
      if (Array.isArray(raw)) {
        return {
          success: true,
          data: raw.map((c) => ({
            ...c,
            type: (c.type || "direct").toLowerCase(),
            participants: (c.participants || []).map((p: any) => p.user || p),
          })) as ChatConversation[],
        };
      }
    } catch {
      // Repli local
    }
  }

  return {
    success: true,
    data: getMockConversations(profile.role),
  };
}

export async function getOrCreateDirectConversationAction(targetUserId: string): Promise<{
  success: boolean;
  data?: ChatConversation;
  error?: string;
}> {
  const { user, profile } = await verifyAuth();
  if (user.id === targetUserId) {
    return { success: false, error: "Impossible de créer une conversation avec soi-même." };
  }

  const token = await getAuthToken();
  if (isRealId(user.id) && isRealId(targetUserId)) {
    try {
      const raw = await gatewayFetch<any>("/messages/direct", {
        method: "POST",
        token,
        body: JSON.stringify({ userId: user.id, targetUserId }),
      });
      revalidatePath("/etudiant/messages");
      revalidatePath("/prof/messages");
      revalidatePath("/admin/messages");
      revalidatePath("/parent/messages");
      return {
        success: true,
        data: {
          ...raw,
          type: (raw?.type || "direct").toLowerCase(),
          participants: (raw?.participants || []).map((p: any) => p.user || p),
        } as ChatConversation,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "Impossible d'ouvrir la discussion.",
      };
    }
  }

  const target = MOCK_USER_DIRECTORY.find((u) => u.id === targetUserId);
  const targetName = target ? `${target.firstName} ${target.lastName}`.trim() : "Interlocuteur";
  const myName = `${profile.firstName || ""} ${profile.lastName || ""}`.trim();

  const newConv: ChatConversation = {
    id: `conv-direct-${targetUserId}`,
    type: "direct",
    title: `✉️ ${myName} & ${targetName}`,
    createdBy: user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    unreadCount: 0,
    participants: target
      ? [
          profile,
          {
            id: target.id,
            role: target.role as any,
            firstName: target.firstName,
            lastName: target.lastName,
            avatarUrl: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]
      : [profile],
  };

  revalidatePath("/etudiant/messages");
  revalidatePath("/prof/messages");
  revalidatePath("/admin/messages");
  revalidatePath("/parent/messages");

  return { success: true, data: newConv };
}

export async function createClassConversationAction(formData: {
  type: "announcement" | "subject_channel";
  title: string;
  classId: string;
  subjectId?: string;
  initialMessage?: string;
}) {
  const { user } = await verifyAuth();
  const token = await getAuthToken();

  if (isRealId(user.id) && isRealId(formData.classId)) {
    try {
      const raw = await gatewayFetch<any>("/messages/class", {
        method: "POST",
        token,
        body: JSON.stringify({
          classGroupId: formData.classId,
          title: formData.title.trim(),
          actorId: user.id,
        }),
      });
      revalidatePath("/etudiant/messages");
      revalidatePath("/prof/messages");
      revalidatePath("/admin/messages");
      return {
        success: true,
        data: {
          ...raw,
          type: (raw?.type || "class").toLowerCase(),
          participants: (raw?.participants || []).map((p: any) => p.user || p),
        } as ChatConversation,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || "Erreur création du salon." };
    }
  }

  const cls = MOCK_CLASSES_LIST.find((c) => c.id === formData.classId);
  const sub = formData.subjectId
    ? MOCK_ALL_SUBJECTS_LIST.find((s) => s.id === formData.subjectId)
    : undefined;

  let finalTitle = formData.title.trim();
  if (sub && !finalTitle.includes(sub.name)) {
    finalTitle = `📚 Salon ${sub.name} — ${cls?.name || "Classe"}`;
  }

  const newConv: ChatConversation = {
    id: `conv-cls-${Date.now()}`,
    type: formData.type,
    title: finalTitle,
    classGroupId: formData.classId,
    subjectId: formData.subjectId || null,
    createdBy: user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    class: cls ? ({ id: cls.id, name: cls.name } as any) : null,
    subject: sub ? ({ id: sub.id, name: sub.name } as any) : null,
    unreadCount: 0,
  };

  revalidatePath("/etudiant/messages");
  revalidatePath("/prof/messages");
  revalidatePath("/admin/messages");
  return { success: true, data: newConv };
}

export async function fetchConversationMessagesAction(
  conversationId: string,
  options?: { limit?: number; before?: string }
): Promise<{
  success: boolean;
  data: ChatMessage[];
  hasMore: boolean;
  error?: string;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();

  if (isRealId(conversationId) && isRealId(user.id)) {
    try {
      const limit = options?.limit || 40;
      const res = await gatewayFetch<any>(
        `/messages/conversations/${encodeURIComponent(conversationId)}/messages?userId=${encodeURIComponent(user.id)}&page=1&limit=${limit}`,
        { token, timeoutMs: 3000 }
      );
      const items = Array.isArray(res?.items) ? res.items : [];
      return {
        success: true,
        data: items.map((m: any) => ({
          ...m,
          attachmentUrl: resolveStorageUrl(m.attachmentKey || m.attachmentUrl),
          isSeen: true,
          status: m.senderId === user.id ? "sent" : "read",
        })) as ChatMessage[],
        hasMore: (res?.page || 1) < (res?.totalPages || 1),
      };
    } catch {
      // Repli local
    }
  }

  return {
    success: true,
    data: getMockMessages(conversationId),
    hasMore: false,
  };
}

export async function toggleMessageReactionAction(
  _messageId: string,
  emoji: string
): Promise<{
  success: boolean;
  data?: ChatMessageReaction[];
  error?: string;
}> {
  const { user } = await verifyAuth();
  return {
    success: true,
    data: [
      {
        emoji,
        count: 1,
        userIds: [user.id],
        hasReacted: true,
      },
    ],
  };
}

export async function createChatSignedUploadUrlAction(formData: {
  conversationId: string;
  fileName: string;
  fileType?: string;
}): Promise<{
  success: boolean;
  signedUrl?: string;
  token?: string;
  path?: string;
  publicUrl?: string;
  filePath?: string;
  error?: string;
}> {
  const cleanFileName = (formData.fileName || "fichier").replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `chat/${formData.conversationId}/${Date.now()}_${cleanFileName}`;
  return {
    success: true,
    path: filePath,
    filePath,
    publicUrl: `/mock-storage/${filePath}`,
  };
}

export async function sendMessageAction(formData: {
  id?: string;
  conversationId: string;
  content: string;
  attachmentUrl?: string;
  attachmentName?: string;
}) {
  const { user, profile } = await verifyAuth();
  const sanitizedContent = sanitizeInputText(formData.content || "");

  if (sanitizedContent) {
    const compliance = checkMessageCompliance(sanitizedContent);
    if (!compliance.isAllowed) {
      return {
        success: false,
        error: `⚠️ Message refusé : ${compliance.reason}`,
      };
    }
  }

  if (!sanitizedContent && !formData.attachmentUrl) {
    return { success: false, error: "Le message ne peut pas être vide." };
  }

  const token = await getAuthToken();
  if (isRealId(formData.conversationId) && isRealId(user.id)) {
    try {
      const raw = await gatewayFetch<any>(
        `/messages/conversations/${encodeURIComponent(formData.conversationId)}/messages`,
        {
          method: "POST",
          token,
          body: JSON.stringify({
            senderId: user.id,
            content: sanitizedContent || (formData.attachmentUrl ? "📎 Pièce jointe partagée" : ""),
            attachmentKey: formData.attachmentUrl || undefined,
          }),
        }
      );
      return {
        success: true,
        data: {
          ...raw,
          attachmentUrl: resolveStorageUrl(raw.attachmentKey || raw.attachmentUrl),
          isSeen: true,
          status: raw.senderId === user.id ? "sent" : "read",
        } as ChatMessage,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "Erreur lors de l'envoi du message.",
      };
    }
  }

  const demoMsg: ChatMessage = {
    id: formData.id || crypto.randomUUID(),
    conversationId: formData.conversationId,
    senderId: user.id,
    content: sanitizedContent || (formData.attachmentUrl ? "📎 Pièce jointe partagée" : ""),
    attachmentUrl: formData.attachmentUrl || null,
    attachmentName: formData.attachmentName
      ? sanitizeInputText(formData.attachmentName, 100)
      : null,
    createdAt: new Date().toISOString(),
    sender: profile,
    isSeen: true,
    status: "sent",
  };

  return { success: true, data: demoMsg };
}

export async function markConversationAsReadAction(conversationId: string): Promise<{
  success: boolean;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();
  if (isRealId(conversationId) && isRealId(user.id)) {
    try {
      await gatewayFetch(
        `/messages/conversations/${encodeURIComponent(conversationId)}/read`,
        {
          method: "POST",
          token,
          body: JSON.stringify({ userId: user.id }),
        }
      );
    } catch {
      // ignore
    }
  }
  return { success: true };
}

export async function deleteMessageAction(_messageId: string): Promise<{
  success: boolean;
  conversationId?: string;
  error?: string;
}> {
  return { success: true };
}

export async function deleteConversationAction(_conversationId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  return { success: true };
}

export async function fetchSupervisedConversationsAction(search?: string): Promise<{
  success: boolean;
  data: ChatConversation[];
  error?: string;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();

  if (!isRealId(user.id)) {
    return { success: true, data: [] };
  }

  try {
    const qs = new URLSearchParams({
      actorId: user.id,
      page: "1",
      limit: "30",
    });
    if (search?.trim()) qs.set("search", search.trim());

    const res = await gatewayFetch<any>(`/messages/supervision?${qs.toString()}`, {
      token,
      timeoutMs: 3500,
    });
    const rawItems = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
    return {
      success: true,
      data: rawItems.map((c: any) => ({
        ...c,
        type: (c.type || "supervised").toLowerCase(),
        participants: (c.participants || []).map((p: any) => p.user || p),
      })) as ChatConversation[],
    };
  } catch (err: any) {
    return {
      success: false,
      data: [],
      error: err?.message || "Erreur lors du chargement de la supervision mineurs.",
    };
  }
}

export async function createSupervisedConversationAction(formData: {
  studentId: string;
  teacherId: string;
  subject?: string;
}): Promise<{
  success: boolean;
  data?: ChatConversation;
  error?: string;
}> {
  const { user } = await verifyAuth();
  const token = await getAuthToken();

  try {
    const raw = await gatewayFetch<any>("/messages/supervised", {
      method: "POST",
      token,
      body: JSON.stringify({
        actorId: user.id,
        studentId: formData.studentId,
        teacherId: formData.teacherId,
        subject: formData.subject?.trim() || undefined,
      }),
    });
    revalidatePath("/admin/messages");
    revalidatePath("/prof/messages");
    revalidatePath("/etudiant/messages");
    revalidatePath("/parent/messages");
    return {
      success: true,
      data: {
        ...raw,
        type: "supervised",
        participants: (raw?.participants || []).map((p: any) => p.user || p),
      } as ChatConversation,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Impossible d'ouvrir le canal encadré.",
    };
  }
}
