import { clearSessionCookie, getSessionId } from "./cookies";
import { refreshToken } from "./opencode";
import { deleteSession, getSession, updateSession, type StoredSession } from "./sessions";

export async function getSessionForPage(): Promise<StoredSession | null> {
  const id = await getSessionId();
  if (!id) return null;
  return getSession(id);
}

export async function getFreshSession(): Promise<StoredSession | null> {
  const id = await getSessionId();
  if (!id) return null;

  const session = await getSession(id);
  if (!session) {
    await clearSessionCookie();
    return null;
  }

  if (session.expiresAt > Date.now() + 60_000) return session;

  try {
    const tokens = await refreshToken(session.refreshToken);
    const updated = await updateSession(session.id, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? session.refreshToken,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      orgId: tokens.org_id ?? session.orgId,
    });
    return updated ?? session;
  } catch {
    await deleteSession(session.id);
    await clearSessionCookie();
    return null;
  }
}

export function publicSession(session: StoredSession | null) {
  if (!session) return { connected: false as const };
  return {
    connected: true as const,
    email: session.email,
    orgName: session.orgName,
    orgId: session.orgId,
  };
}
