import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import AdminDemandesClientView from "./AdminDemandesClientView";

export const dynamic = "force-dynamic";

export default async function AdminDemandesPage() {
  const { profile } = await requireAuthRole(["ADMIN", "DIRECTION", "SUPER_ADMIN", "VIE_SCOLAIRE"]);
  const token = await getAuthToken();
  const isVieScolaire = profile.role === "VIE_SCOLAIRE";

  const [requests, appointments, evaluations, publicInquiries] = await Promise.all([
    gatewayFetch<any[]>("/scolarite/private-requests", { token, timeoutMs: 2500 }).catch(() => []),
    gatewayFetch<any[]>("/scolarite/appointments", { token, timeoutMs: 2500 }).catch(() => []),
    isVieScolaire
      ? Promise.resolve([])
      : gatewayFetch<any[]>("/scolarite/evaluations", { token, timeoutMs: 2500 }).catch(() => []),
    gatewayFetch<any[]>("/scolarite/public-inquiries", { token, timeoutMs: 2500 }).catch(() => []),
  ]);

  return (
    <AdminDemandesClientView
      initialRequests={Array.isArray(requests) ? requests : []}
      initialAppointments={Array.isArray(appointments) ? appointments : []}
      initialEvaluations={Array.isArray(evaluations) ? evaluations : []}
      initialPublicInquiries={Array.isArray(publicInquiries) ? publicInquiries : []}
      hideEvaluations={isVieScolaire}
      token={token}
    />
  );
}
