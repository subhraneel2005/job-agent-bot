import { handleWebChat } from "@/lib/api/handle-chat";
import { getFreshSession } from "@/lib/server/current-session";
import { clearSessionCookie } from "@/lib/server/cookies";
import { getAuthSession } from "@/lib/server/auth-session";
import { deleteSession } from "@/lib/server/sessions";
import { userIdFromSession } from "@/lib/server/user";

export const maxDuration = 120;

export async function POST(request: Request) {
  const authSession = await getAuthSession();
  if (!authSession) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    message?: unknown;
    sessionId?: unknown;
    history?: unknown;
    attachment?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return Response.json({ error: "Message is required." }, { status: 400 });
  }
  if (message.length > 8_000) {
    return Response.json({ error: "Message is too long." }, { status: 400 });
  }

  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.length > 0 && body.sessionId.length <= 100
      ? body.sessionId
      : "default";

  const history =
    Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is { role: "user" | "assistant"; content: string } =>
              Boolean(item) &&
              typeof item === "object" &&
              (item as { role?: unknown }).role !== undefined &&
              ((item as { role: string }).role === "user" || (item as { role: string }).role === "assistant") &&
              typeof (item as { content?: unknown }).content === "string"
          )
          .map((item) => ({ role: item.role, content: item.content.slice(0, 8_000) }))
          .slice(-20)
      : undefined;

  const attachment =
    body.attachment &&
    typeof body.attachment === "object" &&
    typeof (body.attachment as { filename?: unknown }).filename === "string" &&
    typeof (body.attachment as { text?: unknown }).text === "string"
      ? {
          filename: (body.attachment as { filename: string }).filename.slice(0, 200),
          text: (body.attachment as { text: string }).text.slice(0, 12_000),
        }
      : undefined;

  const session = await getFreshSession();
  const userId = userIdFromSession(authSession.user.id);

  try {
    const result = await handleWebChat({
      userId,
      message,
      sessionId,
      history,
      attachment,
      auth: session ? { accessToken: session.accessToken, orgId: session.orgId } : undefined,
    });
    return Response.json(result);
  } catch (error) {
    const messageText = error instanceof Error ? error.message : String(error);
    const entitlement = /insufficient balance|subscription required|entitlement|free-tier/i.test(
      messageText
    );

    if (entitlement) {
      return Response.json(
        {
          error: "opencode_entitlement",
          message:
            "This OpenCode account has no Go subscription or credits. Add a Go plan or Console credits, or disconnect OpenCode to use Cloud AI.",
        },
        { status: 402 }
      );
    }

    if (/\b401\b/.test(messageText) || /\b403\b/.test(messageText)) {
      if (session) await deleteSession(session.id);
      await clearSessionCookie();
      return Response.json(
        { error: "opencode_auth", message: "OpenCode session expired. Reconnect." },
        { status: 401 }
      );
    }

    console.error("web chat failed", error);
    return Response.json(
      { error: "agent_error", message: messageText || "The agent is unavailable." },
      { status: 500 }
    );
  }
}
