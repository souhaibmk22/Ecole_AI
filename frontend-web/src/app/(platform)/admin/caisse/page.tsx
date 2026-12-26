import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import AdminCaisseClientView from "./AdminCaisseClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Caisse & Finances (DA) | Administration",
  description: "Validation des paiements, matrice F02.6, bilans en Dinars et factures PDF.",
};

export default async function AdminCaissePage() {
  const { user } = await requireAuthRole(["ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  const [enrollments, summary] = await Promise.all([
    gatewayFetch<any[]>("/enrollments", { token, timeoutMs: 3000 }).catch(() => []),
    gatewayFetch<any>("/finances/summary?overduePage=1&overdueLimit=8", { token, timeoutMs: 3000 }).catch(() => null),
  ]);

  return (
    <AdminCaisseClientView
      initialEnrollments={Array.isArray(enrollments) ? enrollments : []}
      initialSummary={summary}
      adminId={user.id}
      token={token}
    />
  );
}
