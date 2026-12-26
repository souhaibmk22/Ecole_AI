import ChatClientView from "@/components/platform/ChatClientView";
import { fetchUserConversationsAction } from "@/app/(platform)/messages/actions";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS, getMockConversations } from "@/lib/mock/mockData";
import { Profile, isAdminOrDirectionRole } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Messagerie Administrative & Salons | Mon École en Live",
  description: "Supervisez les échanges et publiez des annonces officielles.",
};

export default async function AdminMessagesPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ADMIN;
  const activeProfile: Profile =
    isAdminOrDirectionRole(profile.role)
      ? (profile as Profile)
      : (MOCK_USERS.ADMIN as Profile);

  const convRes = await fetchUserConversationsAction().catch(() => ({ success: false, data: [] }));
  const initialConversations =
    convRes.data && convRes.data.length > 0 ? convRes.data : getMockConversations("ADMIN");

  return (
    <ChatClientView
      currentUser={activeProfile}
      initialConversations={initialConversations}
    />
  );
}
