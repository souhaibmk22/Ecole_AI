import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import ProfilClientView from "./ProfilClientView";

export const metadata = {
  title: "Mon Profil & Sécurité",
};

export default async function ProfilPage() {
  const profile = await getCurrentUserProfile();
  if (!profile) {
    redirect("/login");
  }
  return <ProfilClientView profile={profile} />;
}
