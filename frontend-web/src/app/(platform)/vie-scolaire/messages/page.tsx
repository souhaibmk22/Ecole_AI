import AdminMessagesPage from "@/app/(platform)/admin/messages/page";
import { requireAuthRole } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";

export default async function VieScolaireMessagesPage() {
  await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  return <AdminMessagesPage />;
}
