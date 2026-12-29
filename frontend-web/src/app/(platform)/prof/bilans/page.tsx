import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import ProfBilansClientView from "./ProfBilansClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Bilans, Avis & Déclaration Urgente | Espace Enseignant",
};

export default async function ProfBilansPage() {
  const [{ profile }, token] = await Promise.all([
    requireAuthRole(["PROF", "ADMIN", "DIRECTION", "SUPER_ADMIN"]),
    getAuthToken(),
  ]);

  const [students, subjects, evaluations] = await Promise.all([
    gatewayFetch<any[]>("/users?role=ETUDIANT", { token, timeoutMs: 3500 }).catch(() => []),
    gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 3500 }).catch(() => []),
    gatewayFetch<any[]>("/scolarite/evaluations", { token, timeoutMs: 3500 }).catch(() => []),
  ]);

  return (
    <ProfBilansClientView
      teacher={profile}
      students={Array.isArray(students) ? students : []}
      subjects={Array.isArray(subjects) ? subjects : []}
      initialEvaluations={Array.isArray(evaluations) ? evaluations : []}
      token={token}
    />
  );
}
