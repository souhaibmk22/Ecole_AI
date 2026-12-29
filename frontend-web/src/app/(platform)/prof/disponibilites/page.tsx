import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import { fetchMyAvailabilitiesAction } from "./actions";
import DisponibilitesClientView from "./DisponibilitesClientView";

export const metadata = {
  title: "Mes Disponibilités & Présences",
};

export default async function ProfDisponibilitesPage() {
  const { profile } = await requireAuthRole(["PROF", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  const [res, attendanceRes] = await Promise.all([
    fetchMyAvailabilitiesAction(),
    gatewayFetch<any>(
      `/scolarite/attendance/paginated?target=TEACHERS&teacherId=${encodeURIComponent(profile.id)}&page=1&limit=100`,
      { token, timeoutMs: 3000 }
    ).catch(() => ({ items: [] })),
  ]);

  const teacherName = `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || "Professeur";

  return (
    <DisponibilitesClientView
      initialSlots={res.data}
      initialPresences={Array.isArray(attendanceRes?.items) ? attendanceRes.items : []}
      teacherName={teacherName}
    />
  );
}
