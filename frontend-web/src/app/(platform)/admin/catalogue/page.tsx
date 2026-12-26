import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import AdminCatalogueClientView from "./AdminCatalogueClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gestion des Offres (DA) | Administration",
  description: "Création, édition et visibilité des offres de formation en Dinars.",
};

export default async function AdminCataloguePage() {
  await requireAuthRole(["ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  const [offers, levels, subjects] = await Promise.all([
    gatewayFetch<any[]>("/catalogue/offers?includeArchived=true", { token, timeoutMs: 3000 }).catch(() => []),
    gatewayFetch<any[]>("/catalogue/levels", { token, timeoutMs: 3000 }).catch(() => []),
    gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 3000 }).catch(() => []),
  ]);

  return (
    <AdminCatalogueClientView
      initialOffers={Array.isArray(offers) ? offers : []}
      levels={Array.isArray(levels) ? levels : []}
      subjects={Array.isArray(subjects) ? subjects : []}
      token={token}
    />
  );
}
