import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { isAdminOrDirectionRole } from "@/lib/types";

export default async function GenericMessagesPage() {
  const profile = await getCurrentUserProfile();
  if (profile?.role === "PROF") {
    redirect("/prof/messages");
  } else if (isAdminOrDirectionRole(profile?.role)) {
    redirect("/admin/messages");
  } else if (profile?.role === "PARENT") {
    redirect("/parent/messages");
  }
  redirect("/etudiant/messages");
}

