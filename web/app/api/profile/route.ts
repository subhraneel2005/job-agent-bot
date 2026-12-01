import { connection } from "next/server";

import { buildProfileData } from "@/lib/api/profile";
import { getAuthSession } from "@/lib/server/auth-session";
import { getFreshSession } from "@/lib/server/current-session";
import { userIdFromSession } from "@/lib/server/user";

export async function GET() {
  await connection();
  const authSession = await getAuthSession();
  if (!authSession) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const session = await getFreshSession();
  const userId = userIdFromSession(authSession.user.id);

  return Response.json(
    buildProfileData(
      userId,
      session
        ? { email: session.email, orgName: session.orgName, orgId: session.orgId }
        : null
    )
  );
}
