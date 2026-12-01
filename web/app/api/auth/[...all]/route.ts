import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { ensureAuthSchema } from "@/lib/db";

const handler = toNextJsHandler(auth);

async function ready() {
  await ensureAuthSchema();
}

export async function GET(request: Request) {
  await ready();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await ready();
  return handler.POST(request);
}
