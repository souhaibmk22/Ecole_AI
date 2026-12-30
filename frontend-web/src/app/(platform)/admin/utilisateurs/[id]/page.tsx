import { notFound } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { Role } from "@/lib/types";
import UserDetailClientView from "./UserDetailClientView";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const { profile: callerProfile } = await requireAuthRole([
    "ADMIN",
    "VIE_SCOLAIRE",
    "DIRECTION",
    "SUPER_ADMIN",
  ]);
  const callerRole = (callerProfile?.role as Role) || "ADMIN";
  const token = await getAuthToken();

  let targetUser: any = null;
  try {
    targetUser = await gatewayFetch<any>(`/users/${encodeURIComponent(id)}`, {
      token,
      timeoutMs: 3000,
    });
  } catch {
    targetUser = null;
  }

  if (!targetUser || !targetUser.id) {
    notFound();
  }

  // Sécurité : un Administrateur ou Vie Scolaire ne peut pas consulter ni modifier le dossier d'un Super Admin / Direction
  if (
    (callerRole === "ADMIN" || callerRole === "VIE_SCOLAIRE") &&
    (targetUser.role === "SUPER_ADMIN" || targetUser.role === "DIRECTION")
  ) {
    notFound();
  }

  const canViewFinance =
    callerRole === "ADMIN" || callerRole === "DIRECTION" || callerRole === "SUPER_ADMIN";

  const [classes, parents, students, links, enrollments, grades, teacherSubjects] =
    await Promise.all([
      gatewayFetch<any[]>("/scolarite/classes", { token, timeoutMs: 2500 }).catch(() => []),
      gatewayFetch<any[]>("/users?role=PARENT", { token, timeoutMs: 2500 }).catch(() => []),
      gatewayFetch<any[]>("/users?role=ETUDIANT", { token, timeoutMs: 2500 }).catch(() => []),
      gatewayFetch<any[]>("/users/parent-links", { token, timeoutMs: 2500 }).catch(() => []),
      targetUser.role === "ETUDIANT" && canViewFinance
        ? gatewayFetch<any[]>(`/enrollments?studentId=${encodeURIComponent(id)}`, {
            token,
            timeoutMs: 2500,
          }).catch(() => [])
        : Promise.resolve([]),
      targetUser.role === "ETUDIANT"
        ? gatewayFetch<any>(`/pedagogie/students/${encodeURIComponent(id)}/grades`, {
            token,
            timeoutMs: 2500,
          }).catch(() => null)
        : Promise.resolve(null),
      targetUser.role === "PROF"
        ? gatewayFetch<any[]>(`/scolarite/teacher-subjects?teacherId=${encodeURIComponent(id)}`, {
            token,
            timeoutMs: 2500,
          }).catch(() => [])
        : Promise.resolve([]),
    ]);

  const relevantLinks = (Array.isArray(links) ? links : []).filter(
    (l: any) => l.studentId === id || l.parentId === id
  );

  return (
    <UserDetailClientView
      user={targetUser}
      callerRole={callerRole}
      allClasses={Array.isArray(classes) ? classes.map((c: any) => ({ id: c.id, name: c.name })) : []}
      allParents={Array.isArray(parents) ? parents : []}
      allStudents={Array.isArray(students) ? students : []}
      initialParentLinks={relevantLinks}
      initialEnrollments={Array.isArray(enrollments) ? enrollments : []}
      initialGrades={grades}
      initialTeacherSubjects={Array.isArray(teacherSubjects) ? teacherSubjects : []}
      initialTab={tab || "profil"}
      token={token}
      actorId={callerProfile?.id || ""}
    />
  );
}
