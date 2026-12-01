import { config } from "../config";
import { log, serializeError } from "../logger";

export type WebSearchHit = {
  title: string;
  url: string;
  snippet: string;
  source?: string;
};

export type WebSearchResult = {
  query: string;
  results: WebSearchHit[];
  cached: boolean;
  credits?: number;
};

export type WebSearchOptions = {
  limit?: number;
  fresh?: boolean;
};

type ApiRow = Record<string, unknown>;

type ApiReply = {
  rows?: ApiRow[];
  usage?: { credits?: number };
  error?: string;
  message?: string;
};

const CACHE_LIMIT = 100;
const cache = new Map<string, { expiresAt: number; value: WebSearchResult }>();
const limiter = { running: 0, started: [] as number[] };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cacheGet(key: string): WebSearchResult | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() >= hit.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function cacheSet(key: string, value: WebSearchResult) {
  cache.set(key, {
    expiresAt: Date.now() + config.crawl4ai.cacheMinutes * 60_000,
    value,
  });
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

/**
 * Keeps us inside the Crawl4AI free tier: 10 requests a minute, 2 at a time.
 * Slots are held for the whole request so a burst queues instead of failing.
 */
async function acquire(): Promise<() => void> {
  const maxConcurrent = Math.max(1, config.crawl4ai.maxConcurrent);
  const maxPerMinute = Math.max(1, config.crawl4ai.maxPerMinute);
  const queuedAt = Date.now();

  for (;;) {
    const now = Date.now();
    limiter.started = limiter.started.filter((at) => now - at < 60_000);
    if (limiter.running < maxConcurrent && limiter.started.length < maxPerMinute) {
      limiter.running += 1;
      limiter.started.push(now);
      return () => {
        limiter.running = Math.max(0, limiter.running - 1);
      };
    }
    if (now - queuedAt > 30_000) {
      throw new Error("Web search is rate limited right now. Try again in a minute.");
    }
    await sleep(750);
  }
}

async function postSearch(query: string): Promise<{ reply: ApiReply; response: Response }> {
  const apiKey = config.crawl4ai.apiKey;
  if (!apiKey) {
    throw new Error("Web search is not configured. Add CRAWL4AI_API_KEY to the environment.");
  }

  const url = `${config.crawl4ai.baseUrl.replace(/\/$/, "")}/tools/search`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.crawl4ai.timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ q: query }),
        signal: controller.signal,
      });
      const reply = (await response.json().catch(() => ({}))) as ApiReply;

      if (response.status === 429 && attempt === 0) {
        const wait = Number(response.headers.get("retry-after")) || 20;
        log.warn("crawl4ai.rate_limited", { retryAfter: wait });
        await sleep(Math.min(wait * 1000, 30_000));
        continue;
      }
      if (response.status === 402) {
        throw new Error("Web search credits are used up for this month. Try again after the reset.");
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error("Web search rejected the Crawl4AI API key.");
      }
      if (!response.ok) {
        throw new Error(
          reply.message ?? reply.error ?? `Web search failed (${response.status}).`
        );
      }

      return { reply, response };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("Web search failed after retrying the rate limit.");
}

export async function webSearch(
  query: string,
  options: WebSearchOptions = {}
): Promise<WebSearchResult> {
  const q = query.trim();
  if (!q) throw new Error("query is required");

  const limit = Math.min(10, Math.max(1, options.limit ?? 6));
  const cacheKey = `${options.fresh ? "fresh:" : ""}${q.toLowerCase()}|${limit}`;

  if (!options.fresh) {
    const hit = cacheGet(cacheKey);
    if (hit) return { ...hit, cached: true };
  }

  const release = await acquire();
  try {
    const { reply, response } = await postSearch(q);
    const rows = Array.isArray(reply.rows) ? reply.rows : [];
    const results: WebSearchHit[] = [];

    for (const row of rows) {
      const url = text(row.url) || text(row.link);
      if (!url || !/^https?:\/\//i.test(url)) continue;
      results.push({
        title: text(row.title) || url,
        url,
        snippet: (text(row.snippet) || text(row.description)).slice(0, 240),
        source: text(row.source) || undefined,
      });
      if (results.length >= limit) break;
    }

    const costHeader = response.headers.get("x-c4-cost");
    const headerCost = costHeader === null ? Number.NaN : Number(costHeader);
    const credits = Number.isFinite(headerCost)
      ? headerCost
      : typeof reply.usage?.credits === "number"
        ? reply.usage.credits
        : undefined;

    const value: WebSearchResult = { query: q, results, cached: false, credits };
    cacheSet(cacheKey, value);

    log.info("crawl4ai.search", {
      query: q.slice(0, 80),
      results: results.length,
      credits: credits ?? null,
      balance: response.headers.get("x-c4-balance") ?? null,
    });

    return value;
  } catch (error) {
    log.warn("crawl4ai.search_failed", { query: q.slice(0, 80), ...serializeError(error) });
    throw error;
  } finally {
    release();
  }
}

export function crawl4aiReady(): boolean {
  return Boolean(config.crawl4ai.apiKey);
}
