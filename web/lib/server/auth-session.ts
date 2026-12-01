import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { ensureAuthSchema } from "@/lib/db";

export async function getAuthSession() {
  await ensureAuthSchema();
  return auth.api.getSession({ headers: await headers() });
}
