import { Chat } from "@/components/chat/chat";
import { apiHealth } from "@/lib/api/health";
import { getAuthSession } from "@/lib/server/auth-session";
import { getSessionForPage, publicSession } from "@/lib/server/current-session";
import { redirect } from "next/navigation";

export const instant = false;

export default async function Page() {
  const authSession = await getAuthSession();
  if (!authSession) {
    redirect("/auth/sign-in?redirectTo=/chat");
  }

  const session = await getSessionForPage();
  return (
    <Chat
      initialSession={publicSession(session)}
      initialHealth={apiHealth()}
      initialUserKey={authSession.user.id}
    />
  );
}
