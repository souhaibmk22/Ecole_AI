import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getStudentClassInfo, requireAuthRole } from "@/lib/auth/serverAuth";
import EtudiantCatalogueClientView from "./EtudiantCatalogueClientView";

export const dynamic = "force-dynamic";

export default async function EtudiantCataloguePage() {
  const { user, profile } = await requireAuthRole(["ETUDIANT", "SUPER_ADMIN", "DIRECTION", "ADMIN"]);
  const token = await getAuthToken();

  const [rawOffers, classInfo, enrollments] = await Promise.all([
    gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 3000 }).catch(() => []),
    getStudentClassInfo(user.id).catch(() => ({ classId: null, className: null })),
    gatewayFetch<any[]>(`/enrollments?studentId=${encodeURIComponent(user.id)}`, {
      token,
      timeoutMs: 3000,
    }).catch(() => []),
  ]);

  const levelFromClass =
    (classInfo?.className || "").match(
      /\b(1AP|2AP|3AP|4AP|5AP|1AM|2AM|3AM|4AM|1AS|2AS|3AS|ADULTE)\b/i
    )?.[1] || "";
  const studentLevel = (profile?.levelCode || user.user_metadata?.levelCode || levelFromClass || "").toUpperCase();

  const activeOffers = (Array.isArray(rawOffers) ? rawOffers : []).filter(
    (o: any) => o.status !== "ARCHIVE" && o.status !== "BROUILLON"
  );

  const enrolledOfferIds = Array.from(
    new Set(
      (Array.isArray(enrollments) ? enrollments : []).flatMap((e: any) =>
        (e.items || []).map((it: any) => it.offerId || it.offer?.id).filter(Boolean)
      )
    )
  );

  return (
    <EtudiantCatalogueClientView
      offers={activeOffers}
      studentId={user.id}
      studentLevel={studentLevel}
      enrolledOfferIds={enrolledOfferIds}
      token={token}
    />
  );
}
