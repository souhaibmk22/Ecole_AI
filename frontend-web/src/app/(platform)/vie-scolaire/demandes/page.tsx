import AdminDemandesPage from "@/app/(platform)/admin/demandes/page";
import { requireAuthRole } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";

export default async function VieScolaireDemandesPage() {
  await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  return <AdminDemandesPage />;
}
