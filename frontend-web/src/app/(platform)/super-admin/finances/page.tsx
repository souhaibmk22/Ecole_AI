import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import AdminCaisseClientView from "@/app/(platform)/admin/caisse/AdminCaisseClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Bilan Financier Global (DA) | Direction",
  description: "Chiffre d'affaires global, recettes mensuelles et impayés réservés à la Direction.",
};

export default async function DirectionFinancesPage() {
  const { user } = await requireAuthRole(["DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  const [enrollments, summary] = await Promise.all([
    gatewayFetch<any[]>("/enrollments", { token, timeoutMs: 3000 }).catch(() => []),
    gatewayFetch<any>("/finances/summary?overduePage=1&overdueLimit=8", {
      token,
      timeoutMs: 3000,
    }).catch(() => null),
  ]);

  return (
    <AdminCaisseClientView
      initialEnrollments={Array.isArray(enrollments) ? enrollments : []}
      initialSummary={summary}
      canViewGlobalFinance={true}
      defaultTab="finances"
      adminId={user.id}
      token={token}
    />
  );
}
