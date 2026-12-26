import ChatClientView from "@/components/platform/ChatClientView";
import { fetchUserConversationsAction } from "@/app/(platform)/messages/actions";
import { getCurrentUserProfile } from "@/lib/auth/serverAuth";
import { MOCK_USERS, getMockConversations } from "@/lib/mock/mockData";
import { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Messagerie & Salons de Classe | Mon École en Live",
  description: "Échangez avec vos professeurs et posez vos questions sur les devoirs.",
};

export default async function EtudiantMessagesPage() {
  const profile = (await getCurrentUserProfile()) || MOCK_USERS.ETUDIANT;
  const activeProfile: Profile =
    profile.role === "ETUDIANT" || profile.role === "SUPER_ADMIN" || profile.role === "DIRECTION" || profile.role === "ADMIN"
      ? (profile as Profile)
      : (MOCK_USERS.ETUDIANT as Profile);

  const convRes = await fetchUserConversationsAction().catch(() => ({ success: false, data: [] }));
  const initialConversations =
    convRes.data && convRes.data.length > 0 ? convRes.data : getMockConversations("ETUDIANT");

  return (
    <ChatClientView
      currentUser={activeProfile}
      initialConversations={initialConversations}
    />
  );
}
