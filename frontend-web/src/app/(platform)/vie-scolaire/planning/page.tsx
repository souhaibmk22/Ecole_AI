import AdminPlanningPage from "@/app/(platform)/admin/planning/page";
import { requireAuthRole } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";

export default async function VieScolairePlanningPage() {
  await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  return <AdminPlanningPage />;
}
