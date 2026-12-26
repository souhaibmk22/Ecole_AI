import { redirect } from "next/navigation";
import PlatformShell from "@/components/platform/PlatformShell";
import { Profile, Role } from "@/lib/types";
import { getAuthenticatedUser, getCurrentUserProfile, getStudentClassInfo } from "@/lib/auth/serverAuth";

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getCurrentUserProfile();

  let studentClassName: string | null = null;
  let studentClassId: string | null = null;

  if (profile?.role === "ETUDIANT") {
    const classInfo = await getStudentClassInfo(user.id);
    studentClassId = classInfo.classId;
    studentClassName = classInfo.className;
  }

  const userProfile: Profile = {
    id: user.id,
    role: (profile?.role as Role) || "etudiant",
    firstName: profile?.firstName || null,
    lastName: profile?.lastName || null,
    avatarUrl: profile?.avatarUrl || null,
    createdAt: profile?.createdAt || user.createdAt,
    updatedAt: profile?.updatedAt || user.createdAt,
    email: user.email,
    className: studentClassName,
    classGroupId: studentClassId,
  };

  return <PlatformShell user={userProfile}>{children}</PlatformShell>;
}

