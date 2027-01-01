import { redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import EtudiantPresencesClientView from "./EtudiantPresencesClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mes Présences & Assiduité | Espace Élève",
};

export default async function EtudiantPresencesPage() {
  const [profile, token] = await Promise.all([
    getCurrentUserProfile(),
    getAuthToken(),
  ]);
  if (!profile) redirect("/login");

  let records: any[] = [];
  if (!profile.id.startsWith("d0000000")) {
    try {
      const res = await gatewayFetch<any>(
        `/scolarite/students/${encodeURIComponent(profile.id)}/attendance`,
        { token, timeoutMs: 12000 }
      );
      if (Array.isArray(res)) {
        records = res;
      } else if (Array.isArray(res?.records)) {
        records = res.records;
      } else if (Array.isArray(res?.items)) {
        records = res.items;
      } else if (Array.isArray(res?.history)) {
        records = res.history;
      }
    } catch {
      records = [];
    }
  }

  return <EtudiantPresencesClientView student={profile} initialRecords={records} />;
}
