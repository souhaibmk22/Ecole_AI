import { requireAuthRole } from "@/lib/auth/serverAuth";
import { fetchMyAvailabilitiesAction } from "./actions";
import DisponibilitesClientView from "./DisponibilitesClientView";

export const metadata = {
  title: "Mes Disponibilités",
};

export default async function ProfDisponibilitesPage() {
  await requireAuthRole(["PROF", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const res = await fetchMyAvailabilitiesAction();
  return <DisponibilitesClientView initialSlots={res.data} />;
}
