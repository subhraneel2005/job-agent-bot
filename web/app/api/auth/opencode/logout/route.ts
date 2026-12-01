import { clearFlowCookie, clearSessionCookie, getSessionId } from "@/lib/server/cookies";
import { deleteSession } from "@/lib/server/sessions";


export async function POST() {
  const id = await getSessionId();
  if (id) await deleteSession(id);
  await clearSessionCookie();
  await clearFlowCookie();
  return Response.json({ ok: true });
}
