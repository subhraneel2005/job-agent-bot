import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth, type BetterAuthOptions } from "better-auth";

import { authDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const githubClientId = process.env.GITHUB_CLIENT_ID;
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;

const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};

if (googleClientId && googleClientSecret) {
  socialProviders.google = { clientId: googleClientId, clientSecret: googleClientSecret };
}

if (githubClientId && githubClientSecret) {
  socialProviders.github = { clientId: githubClientId, clientSecret: githubClientSecret };
}

const trustedOrigins = [
  baseURL,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
].filter((origin, index, all) => all.indexOf(origin) === index);

export const auth = betterAuth({
  appName: "Job Agent",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(authDb, {
    provider: "sqlite",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders,
  trustedOrigins,
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
});

export const enabledSocialProviders = [
  googleClientId && googleClientSecret ? "google" : null,
  githubClientId && githubClientSecret ? "github" : null,
].filter((provider): provider is "google" | "github" => provider !== null);

export type AuthSession = typeof auth.$Infer.Session;
