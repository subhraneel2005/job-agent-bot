import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

const sessionCookie = "job_agent_session";
const flowCookie = "job_agent_flow";
const visitorCookie = "job_agent_visitor";

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function getSessionId(): Promise<string | undefined> {
  return (await cookies()).get(sessionCookie)?.value;
}

export async function setSessionCookie(id: string): Promise<void> {
  (await cookies()).set(sessionCookie, id, { ...base, maxAge: 60 * 60 * 24 * 30 });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(sessionCookie);
}

export async function getFlowId(): Promise<string | undefined> {
  return (await cookies()).get(flowCookie)?.value;
}

export async function setFlowCookie(id: string): Promise<void> {
  (await cookies()).set(flowCookie, id, { ...base, maxAge: 60 * 10 });
}

export async function clearFlowCookie(): Promise<void> {
  (await cookies()).delete(flowCookie);
}

export async function getOrCreateVisitorId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(visitorCookie)?.value;
  if (existing) return existing;
  const id = randomUUID();
  jar.set(visitorCookie, id, { ...base, maxAge: 60 * 60 * 24 * 365 });
  return id;
}
