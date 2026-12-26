import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import SalonsAutoClientView from "./SalonsAutoClientView";

export const dynamic = "force-dynamic";

export default async function AdminSalonsPage() {
  const { profile } = await requireAuthRole([
    "ADMIN",
    "DIRECTION",
    "SUPER_ADMIN",
    "VIE_SCOLAIRE",
  ]);
  const token = await getAuthToken();

  const channels = await gatewayFetch<any[]>("/messages/auto-channels", {
    token,
    timeoutMs: 3000,
  }).catch(() => []);

  const canSync =
    profile?.role === "ADMIN" ||
    profile?.role === "DIRECTION" ||
    profile?.role === "SUPER_ADMIN";

  return (
    <SalonsAutoClientView
      initialChannels={Array.isArray(channels) ? channels : []}
      canSync={canSync}
    />
  );
}
