import { gatewayFetch } from "@/lib/api";
import { getAuthToken, requireAuthRole } from "@/lib/auth/serverAuth";
import { fetchParentChildrenOverviewAction } from "../actions";
import ParentCatalogueClientView from "./ParentCatalogueClientView";

export const dynamic = "force-dynamic";

export default async function ParentCataloguePage() {
  const { user } = await requireAuthRole(["PARENT", "SUPER_ADMIN", "DIRECTION", "ADMIN"]);
  const token = await getAuthToken();

  const [rawOffers, childrenRes] = await Promise.all([
    gatewayFetch<any[]>("/catalogue/offers", { token, timeoutMs: 3000 }).catch(() => []),
    fetchParentChildrenOverviewAction().catch(() => ({ success: false, children: [] })),
  ]);

  const childrenList = Array.isArray(childrenRes?.children) ? childrenRes.children : [];

  const enrollmentsByChild: Record<string, string[]> = {};
  await Promise.all(
    childrenList.map(async (child: any) => {
      const list = await gatewayFetch<any[]>(
        `/enrollments?studentId=${encodeURIComponent(child.id)}`,
        { token, timeoutMs: 2500 }
      ).catch(() => []);
      enrollmentsByChild[child.id] = Array.from(
        new Set(
          (Array.isArray(list) ? list : []).flatMap((e: any) =>
            (e.items || []).map((it: any) => it.offerId || it.offer?.id).filter(Boolean)
          )
        )
      );
    })
  );

  const activeOffers = (Array.isArray(rawOffers) ? rawOffers : []).filter(
    (o: any) => o.status !== "ARCHIVE" && o.status !== "BROUILLON"
  );

  return (
    <ParentCatalogueClientView
      offers={activeOffers}
      parentId={user.id}
      childrenList={childrenList}
      initialEnrolledByChild={enrollmentsByChild}
      token={token}
    />
  );
}
