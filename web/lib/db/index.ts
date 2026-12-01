import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const databasePath = process.env.AUTH_DATABASE_PATH ?? join(process.cwd(), "..", "data", "auth.db");
const databaseFile = databasePath === ":memory:" ? databasePath : resolve(databasePath);

if (databaseFile !== ":memory:") {
  mkdirSync(dirname(databaseFile), { recursive: true });
}

const globalForDb = globalThis as unknown as {
  __jobAgentAuthClient?: ReturnType<typeof createClient>;
};

const client =
  globalForDb.__jobAgentAuthClient ??
  createClient({ url: databaseFile === ":memory:" ? databaseFile : `file:${databaseFile}` });

if (!globalForDb.__jobAgentAuthClient) {
  globalForDb.__jobAgentAuthClient = client;
}

export const authDb = drizzle({ client });

const statements = [
  `CREATE TABLE IF NOT EXISTS "user" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "email" text NOT NULL UNIQUE,
    "email_verified" integer NOT NULL DEFAULT 0,
    "image" text,
    "created_at" integer NOT NULL,
    "updated_at" integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "session" (
    "id" text PRIMARY KEY NOT NULL,
    "expires_at" integer NOT NULL,
    "token" text NOT NULL UNIQUE,
    "created_at" integer NOT NULL,
    "updated_at" integer NOT NULL,
    "ip_address" text,
    "user_agent" text,
    "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS "session_user_id_idx" ON "session" ("user_id")`,
  `CREATE TABLE IF NOT EXISTS "account" (
    "id" text PRIMARY KEY NOT NULL,
    "account_id" text NOT NULL,
    "provider_id" text NOT NULL,
    "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    "access_token" text,
    "refresh_token" text,
    "id_token" text,
    "access_token_expires_at" integer,
    "refresh_token_expires_at" integer,
    "scope" text,
    "password" text,
    "created_at" integer NOT NULL,
    "updated_at" integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "account_user_id_idx" ON "account" ("user_id")`,
  `CREATE TABLE IF NOT EXISTS "verification" (
    "id" text PRIMARY KEY NOT NULL,
    "identifier" text NOT NULL,
    "value" text NOT NULL,
    "expires_at" integer NOT NULL,
    "created_at" integer NOT NULL,
    "updated_at" integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier")`,
];

let schemaReady: Promise<void> | undefined;

export function ensureAuthSchema(): Promise<void> {
  schemaReady ??= (async () => {
    for (const statement of statements) {
      await client.execute(statement);
    }
  })().catch((error) => {
    schemaReady = undefined;
    throw error;
  });

  return schemaReady;
}
