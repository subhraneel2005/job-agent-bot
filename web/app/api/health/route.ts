import { connection } from "next/server";

import { apiHealth } from "@/lib/api/health";

export async function GET() {
  await connection();
  return Response.json(apiHealth());
}
