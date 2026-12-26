import ChatClientView from "@/components/platform/ChatClientView";
import { fetchUserConversationsAction } from "@/app/(platform)/messages/actions";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS, getMockConversations } from "@/lib/mock/mockData";
import { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Messagerie Pédagogique | Mon École en Live",
  description: "Échangez avec vos classes, répondez aux questions et diffusez des annonces.",
};

export default async function ProfMessagesPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.PROF;
  const activeProfile: Profile =
    profile.role === "PROF" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.PROF as Profile);

  const convRes = await fetchUserConversationsAction().catch(() => ({ success: false, data: [] }));
  const initialConversations =
    convRes.data && convRes.data.length > 0 ? convRes.data : getMockConversations("PROF");

  return (
    <ChatClientView
      currentUser={activeProfile}
      initialConversations={initialConversations}
    />
  );
}
