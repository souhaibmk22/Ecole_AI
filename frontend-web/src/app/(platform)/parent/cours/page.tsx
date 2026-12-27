import { fetchParentChildrenOverviewAction } from "../actions";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import ParentCoursClientView from "./ParentCoursClientView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Cours & Supports | Espace Parent",
  description: "Consultation en lecture seule des supports de cours de votre enfant et déblocage des options payantes.",
};

export default async function ParentCoursPage() {
  const [result, token, profile] = await Promise.all([
    fetchParentChildrenOverviewAction(),
    getAuthToken(),
    getCurrentUserProfile(),
  ]);

  return (
    <ParentCoursClientView
      childrenList={result.children || []}
      parentId={profile?.id || ""}
      token={token}
    />
  );
}
