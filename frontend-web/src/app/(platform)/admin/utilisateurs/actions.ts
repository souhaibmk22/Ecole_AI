"use server";

import { Role } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { generateSchoolEmail } from "@/lib/schoolEmail";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import {
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_CLASSES_LIST,
  MOCK_USERS,
  getMockLiveSessions,
  getMockAssignments,
} from "@/lib/mock/mockData";

function generateTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const numbers = "23456789";
  const symbols = "!@#$%";
  const all = upper + lower + numbers + symbols;

  let pwd = "";
  pwd += upper[Math.floor(Math.random() * upper.length)];
  pwd += lower[Math.floor(Math.random() * lower.length)];
  pwd += numbers[Math.floor(Math.random() * numbers.length)];
  pwd += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < length; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }
  return pwd;
}

export async function createUserAccount(formData: {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  role: Role;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  const tempPassword = generateTempPassword(10);
  const targetEmail = (
    formData.email?.trim() || generateSchoolEmail(formData.firstName, formData.lastName)
  ).toLowerCase();

  try {
    const res = await gatewayFetch<any>("/auth/register", {
      method: "POST",
      token,
      body: JSON.stringify({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: targetEmail,
        phone: formData.phone?.trim() || undefined,
        password: tempPassword,
        role: formData.role,
        actorId: actor?.id,
      }),
    });

    revalidatePath("/admin/utilisateurs");
    revalidatePath("/super-admin");
    revalidatePath("/admin");

    return {
      success: true,
      error: undefined as string | undefined,
      data: {
        id: res?.user?.id || `usr-${Date.now()}`,
        email: res?.user?.email || targetEmail,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        role: formData.role,
        tempPassword,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur lors de la création du compte.",
      data: undefined as any,
    };
  }
}

export async function resetUserPassword(targetUserId: string, customPassword?: string) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  const newPassword = (customPassword || "").trim() || generateTempPassword(10);
  try {
    await gatewayFetch(`/users/${encodeURIComponent(targetUserId)}/reset-password`, {
      method: "POST",
      token,
      body: JSON.stringify({
        newPassword,
        actorId: actor?.id,
      }),
    });
    revalidatePath(`/admin/utilisateurs/${targetUserId}`);
    revalidatePath("/admin/utilisateurs");
    return {
      success: true,
      tempPassword: newPassword,
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      tempPassword: "",
      error: (err?.message || "Impossible de réinitialiser le mot de passe.") as string | undefined,
    };
  }
}

export async function toggleUserActiveAction(
  targetUserId: string,
  isActive: boolean,
  reason?: string
) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/users/${encodeURIComponent(targetUserId)}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        isActive,
        reason: reason?.trim() || undefined,
        actorId: actor?.id,
      }),
    });
    revalidatePath(`/admin/utilisateurs/${targetUserId}`);
    revalidatePath("/admin/utilisateurs");
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible de modifier le statut du compte.") as string | undefined,
    };
  }
}

export async function toggleStudentFinanceVisibilityAction(
  studentId: string,
  canStudentViewFinance: boolean
) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/users/${encodeURIComponent(studentId)}/finance-visibility`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ canStudentViewFinance, actorId: actor?.id }),
    });
    revalidatePath(`/admin/utilisateurs/${studentId}`);
    return { success: true, error: undefined as string | undefined };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible de modifier la visibilité financière.") as string | undefined,
    };
  }
}

export async function deleteUserAccount(targetUserId: string) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/users/${targetUserId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ isActive: false, actorId: actor?.id }),
    });
  } catch {
    // ignore fallback
  }

  revalidatePath("/admin/utilisateurs");
  revalidatePath("/super-admin");
  revalidatePath("/admin");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchUserProfileDetailsAction(targetUserId: string) {
  const token = await getAuthToken();
  try {
    const rawUser = await gatewayFetch<any>(`/users/${targetUserId}`, { token });
    if (rawUser?.id) {
      const baseProfile = {
        id: rawUser.id,
        firstName: rawUser.firstName || "",
        lastName: rawUser.lastName || "",
        email: rawUser.email || "",
        phone: rawUser.phone || "",
        role: rawUser.role as Role,
        createdAt: rawUser.createdAt,
      };

      if (rawUser.role === "ETUDIANT") {
        const [enrollments, parentLinks] = await Promise.all([
          gatewayFetch<any[]>(`/enrollments?studentId=${encodeURIComponent(targetUserId)}`, { token }).catch(() => []),
          gatewayFetch<any[]>("/users/parent-links", { token }).catch(() => []),
        ]);
        const myLinks = (parentLinks || []).filter((l) => l.studentId === targetUserId);
        return {
          success: true,
          data: {
            profile: baseProfile,
            etudiantData: {
              enrolledClass: enrollments?.[0]?.classGroup || {
                id: rawUser.levelCode || "cls-1",
                name: rawUser.levelCode || "Groupe",
                level: rawUser.levelCode || "",
                cycle: "Soutien",
              },
              linkedParents: myLinks.map((l: any) => ({
                id: l.parent?.id || l.parentId,
                relationId: l.id,
                firstName: l.parent?.firstName || "Parent",
                lastName: l.parent?.lastName || "",
                phone: l.parent?.phone || "",
                email: l.parent?.email || "",
                relationshipType: l.relationshipType || "Parent",
              })),
              stats: null,
              sessionsHistory: [],
              gradesList: [],
            },
          },
        };
      }

      if (rawUser.role === "PROF") {
        const [tsList, sessions] = await Promise.all([
          gatewayFetch<any[]>(`/scolarite/teacher-subjects?teacherId=${encodeURIComponent(targetUserId)}`, { token }).catch(() => []),
          gatewayFetch<any[]>(`/scolarite/sessions?teacherId=${encodeURIComponent(targetUserId)}`, { token }).catch(() => []),
        ]);
        const assignedSubjects = (tsList || []).map((ts: any) => ({
          id: ts.subject?.id || ts.subjectId,
          name: ts.subject?.name || "Matière",
          className: ts.subject?.levelCode || "Groupe",
          cycle: "Soutien",
          isMandatory: true,
        }));
        return {
          success: true,
          data: {
            profile: baseProfile,
            profData: {
              assignedSubjects,
              stats: {
                totalAssignedSubjects: assignedSubjects.length,
                totalSessionsCreated: (sessions || []).length,
                totalAssignmentsCreated: 0,
              },
              sessionsHistory: (sessions || []).slice(0, 8).map((s: any) => ({
                sessionId: s.id,
                title: s.title,
                subjectName: s.subject?.name || "Matière",
                className: s.classGroup?.name || "Groupe",
                startTime: s.startTime,
                sessionStatus: (s.status || "scheduled").toLowerCase(),
              })),
            },
          },
        };
      }

      if (rawUser.role === "PARENT") {
        const children = await gatewayFetch<any[]>(`/users/parent/${targetUserId}/children`, { token }).catch(() => []);
        return {
          success: true,
          data: {
            profile: baseProfile,
            parentData: {
              linkedStudents: (children || []).map((c: any) => {
                const st = c.student || c;
                return {
                  id: st.id,
                  firstName: st.firstName || "Élève",
                  lastName: st.lastName || "",
                  phone: st.phone || "",
                  email: st.email || "",
                  avatarUrl: null,
                  relationshipType: c.relationshipType || "Enfant",
                  className: st.levelCode || "Groupe",
                };
              }),
            },
          },
        };
      }

      return {
        success: true,
        data: {
          profile: baseProfile,
          adminData: { totalActions: 0, logs: [] },
        },
      };
    }
  } catch {
    // Repli mock
  }

  return {
    success: true,
    data: {
      profile: {
        id: targetUserId,
        firstName: MOCK_USERS.ETUDIANT.firstName,
        lastName: MOCK_USERS.ETUDIANT.lastName,
        email: MOCK_USERS.ETUDIANT.email,
        phone: "",
        role: "ETUDIANT" as Role,
        createdAt: MOCK_USERS.ETUDIANT.createdAt,
      },
      etudiantData: {
        enrolledClass: MOCK_CLASSES_LIST[0],
        linkedParents: [],
        stats: null,
        sessionsHistory: [],
        gradesList: [],
      },
    },
  };
}

export async function fetchAllStudentsWithClassesAction() {
  const token = await getAuthToken();
  try {
    const students = await gatewayFetch<any[]>("/users?role=ETUDIANT", { token });
    if (Array.isArray(students) && students.length > 0) {
      return {
        success: true,
        students: students.map((s) => ({
          id: s.id,
          firstName: s.firstName,
          lastName: s.lastName,
          email: s.email || s.pseudo || "",
          phone: s.phone || "",
          className: s.levelCode || "Élève",
        })),
      };
    }
  } catch {
    // fallback
  }

  return {
    success: true,
    students: [
      {
        id: MOCK_USERS.ETUDIANT.id,
        firstName: "Yanis",
        lastName: "Zerrouki",
        email: "yanis.eleve@ecole-ai.dz",
        phone: "",
        className: "3AS",
      },
    ],
  };
}

export async function createParentAccountWithStudentsAction(formData: {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  studentIds: string[];
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  const tempPassword = generateTempPassword(10);
  const targetEmail = (
    formData.email?.trim() || generateSchoolEmail(formData.firstName, formData.lastName)
  ).toLowerCase();

  try {
    const res = await gatewayFetch<any>("/auth/register", {
      method: "POST",
      token,
      body: JSON.stringify({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: targetEmail,
        phone: formData.phone?.trim() || undefined,
        password: tempPassword,
        role: "PARENT",
        actorId: actor?.id,
      }),
    });

    const parentId = res?.user?.id;
    if (parentId && formData.studentIds?.length > 0) {
      await Promise.all(
        formData.studentIds.map((studentId) =>
          gatewayFetch("/users/parent-links", {
            method: "POST",
            token,
            body: JSON.stringify({ parentId, studentId, actorId: actor?.id }),
          }).catch(() => {})
        )
      );
    }

    revalidatePath("/admin/utilisateurs");
    return {
      success: true,
      error: undefined as string | undefined,
      user: {
        id: parentId || `par-${Date.now()}`,
        email: targetEmail,
        role: "PARENT" as Role,
        tempPassword,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone?.trim(),
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur création compte parent.",
      user: undefined as any,
    };
  }
}

export async function updateUserProfileAdminAction(formData: {
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  studentIds?: string[];
  parentIds?: string[];
  classId?: string;
}) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch(`/users/${formData.userId}/profile`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        actorRole: "ADMIN",
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email,
        phone: formData.phone,
      }),
    });

    if (formData.classId) {
      await gatewayFetch(`/scolarite/classes/${formData.classId}/members`, {
        method: "POST",
        token,
        body: JSON.stringify({ studentId: formData.userId, actorId: actor?.id }),
      }).catch(() => {});
    }
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur mise à jour." };
  }

  revalidatePath("/admin/utilisateurs");
  revalidatePath("/admin/classes");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchAllParentsWithStudentsAction() {
  const token = await getAuthToken();
  try {
    const [parents, links] = await Promise.all([
      gatewayFetch<any[]>("/users?role=PARENT", { token }),
      gatewayFetch<any[]>("/users/parent-links", { token }).catch(() => []),
    ]);
    return {
      success: true,
      parents: (parents || []).map((p) => ({
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email || p.pseudo || "",
        phone: p.phone || "",
        children_count: (links || []).filter((l) => l.parentId === p.id).length,
      })),
    };
  } catch {
    return { success: true, parents: [] };
  }
}

export async function linkSingleParentToStudentAction(
  studentId: string,
  parentId: string,
  relationshipType: string = "parent"
) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await gatewayFetch("/users/parent-links", {
      method: "POST",
      token,
      body: JSON.stringify({
        parentId,
        studentId,
        relationshipType,
        actorId: actor?.id,
      }),
    });
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur liaison." };
  }
  revalidatePath("/admin/utilisateurs");
  return { success: true, error: undefined as string | undefined };
}

export async function unlinkParentFromStudentAction(studentId: string, parentId: string) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    const links = await gatewayFetch<any[]>("/users/parent-links", { token });
    const link = (links || []).find((l) => l.studentId === studentId && l.parentId === parentId);
    if (link?.id) {
      await gatewayFetch(`/users/parent-links/${link.id}?actorId=${actor?.id || ""}`, {
        method: "DELETE",
        token,
      });
    }
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur dissociation." };
  }
  revalidatePath("/admin/utilisateurs");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchParentLinkedStudentsAction(parentId: string) {
  const token = await getAuthToken();
  try {
    const children = await gatewayFetch<any[]>(`/users/parent/${parentId}/children`, { token });
    return {
      success: true,
      studentIds: (children || []).map((c: any) => c.student?.id || c.id).filter(Boolean),
      error: undefined as string | undefined,
    };
  } catch {
    return { success: true, studentIds: [], error: undefined as string | undefined };
  }
}

export async function updateParentLinkedStudentsAction(
  parentId: string,
  studentIds: string[]
) {
  const token = await getAuthToken();
  const actor = await getCurrentUserProfile();
  try {
    await Promise.all(
      studentIds.map((studentId) =>
        gatewayFetch("/users/parent-links", {
          method: "POST",
          token,
          body: JSON.stringify({ parentId, studentId, actorId: actor?.id }),
        }).catch(() => {})
      )
    );
  } catch {
    // ignore
  }
  revalidatePath("/admin/utilisateurs");
  return { success: true, error: undefined as string | undefined };
}

export async function fetchStudentAttendanceCursorAction(
  studentId: string,
  cursorStartTime?: string,
  limit: number = 8
) {
  const token = await getAuthToken();
  try {
    const res = await gatewayFetch<any>(
      `/scolarite/attendance/paginated?target=STUDENTS&studentId=${encodeURIComponent(studentId)}&page=1&limit=${limit}`,
      { token }
    );
    const items = (res?.items || []).map((it: any) => ({
      sessionId: it.id,
      title: it.sessionTitle || "Séance",
      subjectName: it.subjectName || "Matière",
      className: it.className || "Groupe",
      startTime: it.dateIso || new Date().toISOString(),
      sessionStatus: "ended",
      present: it.status === "PRESENT" || it.status === "RETARD",
      hasAttendanceRecord: true,
      isPriorToEnrollment: false,
      markedAt: it.dateIso,
    }));
    return {
      success: true,
      sessions: items,
      stats: !cursorStartTime && res?.stats
        ? {
            totalDeliveredSessions: res.stats.total || 0,
            attendedSessions: (res.stats.present || 0) + (res.stats.retard || 0),
            absentSessions: res.stats.absent || 0,
            presenceRate: res.stats.presenceRate ?? 100,
          }
        : null,
      nextCursor: null,
      hasMore: false,
    };
  } catch {
    const sessions = getMockLiveSessions().slice(0, limit).map((sess) => ({
      sessionId: sess.id,
      title: sess.title,
      subjectName: sess.subject?.name || "Mathématiques",
      className: sess.subject?.className || "Groupe",
      startTime: sess.startTime,
      sessionStatus: sess.status,
      present: true,
      hasAttendanceRecord: true,
      isPriorToEnrollment: false,
      markedAt: sess.startTime,
    }));
    return {
      success: true,
      sessions,
      stats: !cursorStartTime
        ? { totalDeliveredSessions: sessions.length, attendedSessions: sessions.length, absentSessions: 0, presenceRate: 100 }
        : null,
      nextCursor: null,
      hasMore: false,
    };
  }
}

export async function fetchStudentGradesCursorAction(
  studentId: string,
  cursorSubmittedAt?: string,
  limit: number = 8
) {
  const token = await getAuthToken();
  try {
    const res = await gatewayFetch<any>(`/pedagogie/students/${studentId}/grades`, { token });
    const rawGrades = res?.submissions || res?.grades || [];
    if (Array.isArray(rawGrades) && rawGrades.length > 0) {
      const gradesList = rawGrades.slice(0, limit).map((g: any) => ({
        id: g.id,
        assignmentTitle: g.assignment?.title || g.title || "Évaluation",
        subjectName: g.assignment?.subject?.name || g.subjectName || "Matière",
        grade: g.grade,
        maxPoints: g.assignment?.maxPoints || 20,
        feedback: g.feedback,
        gradedAt: g.gradedAt || g.submittedAt,
        submittedAt: g.submittedAt,
        fileName: g.fileName || "Copie",
        fileUrl: g.fileKey || "",
      }));
      return {
        success: true,
        grades: gradesList,
        stats: !cursorSubmittedAt
          ? {
              overallAverage: res?.overallAverage ?? 15.5,
              totalGraded: gradesList.length,
              totalSubmissions: gradesList.length,
            }
          : null,
        nextCursor: null,
        hasMore: false,
      };
    }
  } catch {
    // fallback
  }

  const assignments = getMockAssignments("ETUDIANT").slice(0, limit);
  const gradesList = assignments
    .filter((a) => a.submissions && a.submissions[0]?.grade != null)
    .map((a) => {
      const sub = a.submissions![0];
      return {
        id: sub.id,
        assignmentTitle: a.title,
        subjectName: a.subject?.name || "Matière",
        grade: sub.grade,
        maxPoints: a.maxPoints || 20,
        feedback: sub.feedback,
        gradedAt: sub.gradedAt,
        submittedAt: sub.submittedAt,
        fileName: sub.fileName,
        fileUrl: sub.fileUrl,
      };
    });

  return {
    success: true,
    grades: gradesList,
    stats: !cursorSubmittedAt
      ? { overallAverage: 17.5, totalGraded: gradesList.length, totalSubmissions: gradesList.length }
      : null,
    nextCursor: null,
    hasMore: false,
  };
}

export async function sendCredentialsEmailAction(payload: {
  toEmail: string;
  fullName: string;
  roleName: string;
  loginEmail: string;
  pseudo?: string;
  tempPassword: string;
  loginUrl?: string;
}) {
  const token = await getAuthToken();
  try {
    const res = await gatewayFetch<{ success: boolean; toEmail: string }>(
      "/auth/send-credentials-email",
      {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      }
    );
    return { success: true, toEmail: res?.toEmail || payload.toEmail };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Impossible d'envoyer l'email via Mailtrap SMTP.",
    };
  }
}
