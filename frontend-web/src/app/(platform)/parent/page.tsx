import { fetchParentChildrenOverviewAction } from "./actions";
import { fetchUserMeetingsAction } from "@/app/(platform)/admin/planning/actions";
import ParentDashboardClientView from "./ParentDashboardClientView";
import { MOCK_PARENT_CHILDREN, MOCK_MEETINGS } from "@/lib/mock/mockData";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Espace Parent | Mon École en Live",
  description: "Suivi scolaire, assiduité, notes et devoirs de vos enfants.",
};

export default async function ParentDashboardPage() {
  let children = MOCK_PARENT_CHILDREN;
  let meetings = MOCK_MEETINGS;
  let parentProfile = await getCurrentUserProfile();

  try {
    const result = await fetchParentChildrenOverviewAction();
    if (result.success && result.children && result.children.length > 0) {
      children = result.children;
    }
    if (result.parentProfile) {
      parentProfile = result.parentProfile as any;
    }

    const meetingsRes = await fetchUserMeetingsAction();
    if (meetingsRes.success && meetingsRes.data && meetingsRes.data.length > 0) {
      meetings = meetingsRes.data;
    }
  } catch (e) {
    // Mode démo silencieux
  }

  return (
    <ParentDashboardClientView
      initialChildren={children}
      parentProfile={
        parentProfile
          ? {
              id: parentProfile.id,
              firstName: parentProfile.firstName,
              lastName: parentProfile.lastName,
              email: parentProfile.email,
            }
          : undefined
      }
      initialMeetings={meetings}
    />
  );
}
