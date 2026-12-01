import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const rootEnv = join(process.cwd(), "..", ".env");
if (existsSync(rootEnv)) {
  for (const line of readFileSync(rootEnv, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 0) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function env(name: string): string | undefined {
  const v = process.env[name];
  return v === undefined || v === "" ? undefined : v;
}

function num(name: string, fallback: number): number {
  const raw = env(name);
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const raw = env(name)?.toLowerCase();
  if (!raw) return fallback;
  return ["1", "true", "yes", "on"].includes(raw);
}

function list(name: string): string[] {
  return (env(name) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const dataDir = env("DATA_DIR") ?? join(process.cwd(), "..", "data");
mkdirSync(dataDir, { recursive: true });
mkdirSync(join(dataDir, "backups"), { recursive: true });

export const config = {
  telegramToken: env("TELEGRAM_BOT_TOKEN") ?? "",
  opencode: {
    apiKey: env("OPENCODE_API_KEY") ?? "",
    baseUrl: env("OPENCODE_API_URL") ?? "https://opencode.ai/inference/go/openai/v1",
    model: env("OPENCODE_MODEL") ?? "deepseek-v4.1-flash",
    sttModel: env("OPENCODE_STT_MODEL") ?? "whisper-1",
    timeoutMs: num("OPENCODE_TIMEOUT_MS", 120_000),
  },
  stt: {
    provider: (env("STT_PROVIDER") ?? "whispercpp").toLowerCase(),
    whisperBin: env("WHISPER_CPP_BIN") ?? "whisper-cli",
    whisperModel: env("WHISPER_CPP_MODEL") ?? join(process.cwd(), "models", "ggml-base.en.bin"),
    whisperLang: env("WHISPER_CPP_LANG") ?? "en",
    whisperThreads: num("WHISPER_CPP_THREADS", 4),
    ffmpegBin: env("FFMPEG_BIN") ?? "ffmpeg",
    timeoutMs: num("STT_TIMEOUT_MS", 120_000),
    apiUrl:
      env("STT_API_URL") ??
      (env("OPENAI_API_KEY") ? "https://api.openai.com/v1/audio/transcriptions" : ""),
    apiKey: env("STT_API_KEY") ?? env("OPENAI_API_KEY") ?? "",
    model: env("STT_MODEL") ?? "whisper-1",
  },
  allowlist: list("ALLOWED_USER_IDS").map((s) => Number(s)).filter(Number.isFinite),
  timezone: env("TZ") ?? "Asia/Kolkata",
  discovery: {
    cron: env("CRON_DISCOVERY") ?? "0 8 * * *",
    freshnessDays: num("FRESHNESS_DAYS", 14),
    topN: num("DIGEST_TOP_N", 8),
    minFit: num("MIN_FIT", 70),
    maxPerSource: num("MAX_PER_SOURCE", 25),
    careerScanLimit: num("CAREER_SCAN_LIMIT", 3),
    sources: list("SOURCES"),
    webSearchRss: list("WEB_SEARCH_RSS"),
  },
  crawl4ai: {
    apiKey: env("CRAWL4AI_API_KEY") ?? "",
    baseUrl: env("CRAWL4AI_BASE_URL") ?? "https://api.crawl4ai.com",
    maxPerMinute: num("CRAWL4AI_MAX_PER_MINUTE", 8),
    maxConcurrent: num("CRAWL4AI_MAX_CONCURRENT", 2),
    cacheMinutes: num("CRAWL4AI_CACHE_MINUTES", 30),
    timeoutMs: num("CRAWL4AI_TIMEOUT_MS", 20_000),
  },
  memory: {
    ragDimensions: num("RAG_DIMENSIONS", 512),
    ragChunkChars: num("RAG_CHUNK_CHARS", 900),
    ragChunkOverlap: num("RAG_CHUNK_OVERLAP", 120),
    recallK: num("RECALL_K", 5),
  },
  email: {
    dryRun: bool("DRY_RUN", true),
    from: env("EMAIL_FROM") ?? "job-agent-bot@example.com",
    replyTo: env("EMAIL_REPLY_TO") ?? "",
    resendApiKey: env("RESEND_API_KEY") ?? "",
    smtpUrl: env("SMTP_URL") ?? "",
  },
  user: {
    name: env("USER_NAME") ?? "",
    email: env("USER_EMAIL") ?? "",
    github: env("USER_GITHUB") ?? "",
    linkedin: env("USER_LINKEDIN") ?? "",
    website: env("USER_WEBSITE") ?? "",
  },
  followUpDays: list("FOLLOW_UP_DAYS").map(Number).filter(Number.isFinite).length
    ? list("FOLLOW_UP_DAYS").map(Number).filter(Number.isFinite)
    : [4, 10],
  dataDir,
  dbPath: join(dataDir, "agent.db"),
  logPath: join(dataDir, "agent.log"),
  backupDir: join(dataDir, "backups"),
  maxAgentSteps: num("MAX_AGENT_STEPS", 8),
  maxResponseChars: num("MAX_RESPONSE_CHARS", 4000),
} as const;

export type Config = typeof config;

export function requireSecrets(): string[] {
  const missing: string[] = [];
  if (!config.telegramToken) missing.push("TELEGRAM_BOT_TOKEN");
  if (!config.opencode.apiKey) missing.push("OPENCODE_API_KEY");
  return missing;
}
