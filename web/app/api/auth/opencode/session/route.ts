import { getFreshSession, publicSession } from "@/lib/server/current-session";


export async function GET() {
  const session = await getFreshSession();
  return Response.json(publicSession(session));
}
