import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { fetchParentChildrenOverviewAction } from "../actions";
import { MOCK_PARENT_CHILDREN } from "@/lib/mock/mockData";
import ParentPaiementsClientView from "./ParentPaiementsClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Paiements & Offres | Espace Parent",
  description: "Offres actives, séances restantes, règlement des tranches et factures PDF en Dinars (DA).",
};

export default async function ParentPaiementsPage() {
  const { user } = await requireAuthRole(["PARENT", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  const [overview, offers] = await Promise.all([
    fetchParentChildrenOverviewAction().catch(() => ({ success: false, children: [] })),
    gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 3000 }).catch(() => []),
  ]);

  const childrenList =
    overview.success && overview.children.length > 0 ? overview.children : MOCK_PARENT_CHILDREN;

  return (
    <ParentPaiementsClientView
      childrenList={childrenList}
      parentId={user.id}
      initialOffers={Array.isArray(offers) ? offers : []}
      token={token}
    />
  );
}
