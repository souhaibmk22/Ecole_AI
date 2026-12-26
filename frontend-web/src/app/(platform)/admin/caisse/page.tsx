import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import AdminCaisseClientView from "./AdminCaisseClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Caisse & Finances (DA) | Administration",
  description: "Validation des paiements, matrice F02.6, bilans en Dinars et factures PDF.",
};

import { isDirectionRole } from "@/lib/types";

export default async function AdminCaissePage() {
  const { user, profile } = await requireAuthRole(["ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();
  const canViewGlobalFinance = isDirectionRole(profile?.role);

  const [enrollments, summary] = await Promise.all([
    gatewayFetch<any[]>("/enrollments", { token, timeoutMs: 3000 }).catch(() => []),
    canViewGlobalFinance
      ? gatewayFetch<any>("/finances/summary?overduePage=1&overdueLimit=8", {
          token,
          timeoutMs: 3000,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  return (
    <AdminCaisseClientView
      initialEnrollments={Array.isArray(enrollments) ? enrollments : []}
      initialSummary={summary}
      canViewGlobalFinance={canViewGlobalFinance}
      adminId={user.id}
      token={token}
    />
  );
}
