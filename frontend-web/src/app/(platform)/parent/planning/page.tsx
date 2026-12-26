import { fetchParentChildrenOverviewAction } from "../actions";
import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";
import ParentPlanningClientView from "./ParentPlanningClientView";
import { MOCK_PARENT_CHILDREN, MOCK_MEETINGS } from "@/lib/mock/mockData";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Planning & Replays | Espace Parent",
  description: "Emploi du temps, assiduité et replays des cours de votre enfant.",
};

export default async function ParentPlanningPage() {
  const result = await fetchParentChildrenOverviewAction();
  const meetingsRes = await fetchUserMeetingsAction();

  const effectiveChildren =
    result.children && result.children.length > 0
      ? result.children
      : MOCK_PARENT_CHILDREN;

  const effectiveMeetings =
    meetingsRes.success && meetingsRes.data && meetingsRes.data.length > 0
      ? meetingsRes.data
      : MOCK_MEETINGS;

  return (
    <ParentPlanningClientView
      initialChildren={effectiveChildren}
      parentProfile={
        result.parentProfile || {
          id: "d0000000-0000-0000-0000-000000000005",
          firstName: "Sophie",
          lastName: "Martin",
          email: "parent@monecoleenlive.fr",
        }
      }
      initialMeetings={effectiveMeetings}
    />
  );
}
