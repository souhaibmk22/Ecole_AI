import ChatClientView from "@/components/platform/ChatClientView";
import { fetchUserConversationsAction } from "@/app/(platform)/messages/actions";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS, getMockConversations } from "@/lib/mock/mockData";
import { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Messagerie Établissement | Espace Parent",
  description: "Échangez directement avec les professeurs et la direction de l'école.",
};

export default async function ParentMessagesPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PARENT;
  const activeProfile: Profile =
    profile.role === "PARENT" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.PARENT as Profile);

  const convRes = await fetchUserConversationsAction().catch(() => ({ success: false, data: [] }));
  const initialConversations =
    convRes.data && convRes.data.length > 0 ? convRes.data : getMockConversations("PARENT");

  return (
    <ChatClientView
      currentUser={activeProfile}
      initialConversations={initialConversations}
    />
  );
}
