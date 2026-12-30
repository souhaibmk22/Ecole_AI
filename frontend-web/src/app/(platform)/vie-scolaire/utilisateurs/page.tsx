import AdminUsersPage from "@/app/(platform)/admin/utilisateurs/page";
import { requireAuthRole } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";

export default async function VieScolaireUtilisateursPage() {
  await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  return <AdminUsersPage />;
}
