import { redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import DemandesClientView from "./DemandesClientView";

export const dynamic = "force-dynamic";

export default async function DemandesPage() {
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/login");
  const token = await getAuthToken();

  const [subjects, teachers, requests, appointments, evaluations] = await Promise.all([
    gatewayFetch<any[]>("/catalogue/subjects", { token, timeoutMs: 2500 }).catch(() => []),
    gatewayFetch<any[]>("/users?role=PROF", { token, timeoutMs: 2500 }).catch(() => []),
    gatewayFetch<any[]>(`/scolarite/private-requests?requesterId=${encodeURIComponent(profile.id)}`, {
      token,
      timeoutMs: 2500,
    }).catch(() => []),
    gatewayFetch<any[]>(`/scolarite/appointments?requesterId=${encodeURIComponent(profile.id)}`, {
      token,
      timeoutMs: 2500,
    }).catch(() => []),
    gatewayFetch<any[]>(`/scolarite/evaluations?studentId=${encodeURIComponent(profile.id)}`, {
      token,
      timeoutMs: 2500,
    }).catch(() => []),
  ]);

  return (
    <DemandesClientView
      subjects={Array.isArray(subjects) ? subjects : []}
      teachers={Array.isArray(teachers) ? teachers : []}
      initialRequests={Array.isArray(requests) ? requests : []}
      initialAppointments={Array.isArray(appointments) ? appointments : []}
      initialEvaluations={Array.isArray(evaluations) ? evaluations : []}
    />
  );
}
