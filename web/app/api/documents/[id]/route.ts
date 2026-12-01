import { connection } from "next/server";

import { getDocument } from "@/lib/api/memory/db";
import { getAuthSession } from "@/lib/server/auth-session";
import { userIdFromSession } from "@/lib/server/user";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();
  const authSession = await getAuthSession();
  if (!authSession) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const userId = userIdFromSession(authSession.user.id);
  const document = getDocument(userId, Number(id));

  if (!document) {
    return Response.json({ error: "Document not found." }, { status: 404 });
  }

  return Response.json({
    id: document.id,
    filename: document.filename,
    mime: document.mime,
    chars: document.chars,
    text: document.text,
  });
}
