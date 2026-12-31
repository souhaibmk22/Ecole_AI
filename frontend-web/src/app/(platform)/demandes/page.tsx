import { redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import DemandesClientView from "./DemandesClientView";

export const dynamic = "force-dynamic";

export default async function DemandesPage() {
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/login");
  const token = await getAuthToken();

  const [subjects, teachers, requests, appointments, evaluations, accessRes] = await Promise.all([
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
    profile.role === "ETUDIANT"
      ? gatewayFetch<any>(`/enrollments/student/${encodeURIComponent(profile.id)}/access`, {
          token,
          timeoutMs: 2500,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const rawSubjects = Array.isArray(subjects) ? subjects : [];
  const authorizedIds: string[] = Array.isArray(accessRes?.authorizedSubjectIds)
    ? accessRes.authorizedSubjectIds
    : [];
  const filteredSubjects =
    profile.role === "ETUDIANT" && authorizedIds.length > 0
      ? rawSubjects.filter((s: any) => authorizedIds.includes(s.id))
      : rawSubjects;

  return (
    <DemandesClientView
      subjects={filteredSubjects}
      teachers={Array.isArray(teachers) ? teachers : []}
      initialRequests={Array.isArray(requests) ? requests : []}
      initialAppointments={Array.isArray(appointments) ? appointments : []}
      initialEvaluations={Array.isArray(evaluations) ? evaluations : []}
    />
  );
}
