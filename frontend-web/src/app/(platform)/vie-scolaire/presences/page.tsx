import AdminPresencesPage from "@/app/(platform)/admin/presences/page";
import { requireAuthRole } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";

export default async function VieScolairePresencesPage() {
  await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  return <AdminPresencesPage />;
}
