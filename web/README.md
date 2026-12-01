# Job Agent web

A minimal, iMessage-style chat UI for the job agent.

## Architecture

- **Next.js 16** (`web/`) — UI, API route handlers, OpenCode sign-in, session cookies
- **Node SQLite** — the shared agent state (`../data/agent.db` by default)
- **Agent core** — `lib/api/` contains a Node-compatible copy of the agent loop, memory, discovery, scoring, and outreach code used by the chat API. Keep it in sync with the root modules when changing agent behavior; the Telegram bot keeps the Bun-native copy.

The browser never sees OpenCode tokens. Tokens live in the Next server's local session store; the browser only holds an httpOnly session cookie.

## Run locally

Requires **Node.js 22.5+** (for `node:sqlite`) and npm.

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page, `/chat` for the app, and `/pricing` for plans.

- `/` — landing page
- `/pricing` — the ₹99 (bring your own OpenCode) and ₹199 (fully managed) plans
- `/chat` — the agent chat, sessions, attachments, and profile screen

Production build:

```bash
npm run build
npm start
```

The API routes run inside the same Next.js process. There is no separate API server.

## Chat features

- Chat sessions live in the sidebar. Pin up to 3; pinned chats stay at the top and can be unpinned.
- Attach PDF, DOCX, or Markdown from the composer. Extracted text is stored in memory and used to update the profile.
- State-changing actions ask for confirmation first.

## Web search

The agent has a `web_search` tool backed by [Crawl4AI Cloud](https://crawl4ai.com). It returns ranked titles, URLs, and snippets for fresh funding news, hiring pages, company facts, and news.

Set `CRAWL4AI_API_KEY` in the root `../.env` (or `web/.env.local`). The key stays server-side; the browser never sees it.

The client keeps itself inside the free tier:

- 8 requests a minute (free tier allows 10), 2 at a time
- 30-minute cache for identical queries, so repeats cost nothing
- a single retry when the API answers `429`
- clear errors for exhausted credits or an invalid key

Tune it with `CRAWL4AI_MAX_PER_MINUTE`, `CRAWL4AI_MAX_CONCURRENT`, `CRAWL4AI_CACHE_MINUTES`, and `CRAWL4AI_TIMEOUT_MS`.

## Authentication

The web app uses **Better Auth** with **Drizzle ORM** and a local SQLite file at `../data/auth.db`. The tables are created automatically on the first auth request, so there is no migration step for a fresh checkout.

Routes:

- `/auth/sign-in` — email + password, plus Google/GitHub when configured
- `/auth/sign-up` — create an account
- `/auth/sign-out` — ends the session
- `/api/auth/[...all]` — Better Auth route handler

`/chat`, the profile screen, and the agent APIs require a signed-in session. The landing and pricing pages stay public. Agent memory is keyed to the signed-in user id; signing in on another browser brings the same agent data with it.

### Environment

```env
BETTER_AUTH_SECRET=<32+ random chars>
BETTER_AUTH_URL=http://localhost:3000
# AUTH_DATABASE_PATH=../data/auth.db
```

Generate a secret with `openssl rand -base64 32`.

### Google and GitHub

Create OAuth apps with these redirect URIs and add the credentials to `web/.env`. GitHub OAuth apps also need the **Email addresses: Read-only** account permission so Better Auth can read the primary email.

| Provider | Redirect URI |
| --- | --- |
| Google | `http://localhost:3000/api/auth/callback/google` |
| GitHub | `http://localhost:3000/api/auth/callback/github` |

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

Restart the app after adding them. Providers only appear on the sign-in page when both the client ID and secret are present, so email/password keeps working without them.

`BETTER_AUTH_TRUSTED_ORIGINS` accepts extra origins (comma-separated) if you open the app from another host or port.

### Schema

`lib/db/schema.ts` holds the Better Auth tables (`user`, `session`, `account`, `verification`). To regenerate migrations after changing the schema:

```bash
npm run db:push
```

## OpenCode sign-in

1. Click **Connect** in the header.
2. Open the approval link and sign in to [OpenCode Console](https://opencode.ai/console).
3. Pick a workspace and approve.
4. The dialog finishes automatically once the browser flow returns.

The flow uses the OAuth device authorization grant (`client_id: opencode-cli`) against `https://opencode.ai/console`. Requests use the resulting access token with `x-org-id`.

If you do not connect an account, the web app falls back to the root project's `OPENCODE_API_KEY` cloud key. The web config loads `../.env` automatically, so the existing key works without copying it.

## Environment

Create `web/.env.local` only if you need overrides:

```env
# DATA_DIR=../data
# OPENCODE_SERVER=https://opencode.ai/console
# OPENCODE_WEB_BASE_URL=https://opencode.ai/inference/go/openai/v1
# OPENCODE_WEB_MODEL=deepseek-v4.1-flash
```

The root `../.env` must contain a valid `OPENCODE_API_KEY` for cloud fallback.

## Session storage

Local development stores sessions in `web/.data/sessions.json` (gitignored, mode `0600`). This is single-machine only. For production, replace `lib/server/sessions.ts` with a database or secret manager.

## Not implemented yet

Gmail sending, calendar booking, billing, and multi-tenant accounts. The current web app is a single-user chat surface over the existing agent.
