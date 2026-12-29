import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import ProfPaiementsClientView from "./ProfPaiementsClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mes Paiements | Espace Enseignant",
  description: "Consultation de vos heures effectuées et rémunérations en Dinars (DA).",
};

export default async function ProfPaiementsPage() {
  const { profile } = await requireAuthRole(["PROF", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  let summary: any = null;
  try {
    summary = await gatewayFetch<any>(
      `/scolarite/teachers/${encodeURIComponent(profile.id)}/payroll-summary`,
      { token, timeoutMs: 4000 }
    );
  } catch {
    summary = null;
  }

  return (
    <ProfPaiementsClientView
      teacherName={`${profile.firstName || ""} ${profile.lastName || ""}`.trim() || "Enseignant"}
      summary={summary}
    />
  );
}
