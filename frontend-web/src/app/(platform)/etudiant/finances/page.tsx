import { redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import EtudiantFinancesClientView from "./EtudiantFinancesClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mon État Financier (DA) | Espace Élève",
};

export default async function EtudiantFinancesPage() {
  const [profile, token] = await Promise.all([
    getCurrentUserProfile(),
    getAuthToken(),
  ]);
  if (!profile) redirect("/login");

  let accessData: any = null;
  if (!profile.id.startsWith("d0000000")) {
    try {
      accessData = await gatewayFetch<any>(
        `/enrollments/student/${encodeURIComponent(profile.id)}/access`,
        { token, timeoutMs: 4000 }
      );
    } catch {
      accessData = null;
    }
  }

  return (
    <EtudiantFinancesClientView
      student={profile}
      accessData={accessData}
      token={token}
    />
  );
}
