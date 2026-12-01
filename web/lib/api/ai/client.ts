import { config } from "../config";
import { log } from "../logger";
import { aiAuthStore, type AiAuth } from "./context";

export type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | ContentPart[] | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
};

export type ToolDefinition = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type AssistantMessage = {
  role: "assistant";
  content: string | null;
  tool_calls?: ToolCall[];
};

export type CompletionResult = {
  message: AssistantMessage;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
};

function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function chatCompletion(opts: {
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  toolChoice?: "auto" | "none";
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
  session?: string;
  auth?: AiAuth;
}): Promise<CompletionResult> {
  const auth = opts.auth ?? aiAuthStore.getStore();
  const apiKey = auth?.apiKey ?? config.opencode.apiKey;
  const baseUrl = auth?.baseUrl ?? config.opencode.baseUrl;
  const model = auth?.model ?? config.opencode.model;

  if (!apiKey) {
    throw new Error("No AI credentials. Connect OpenCode or set OPENCODE_API_KEY.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.opencode.timeoutMs);
  const body: Record<string, unknown> = {
    model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.4,
    max_tokens: opts.maxTokens ?? 4096,
  };
  if (opts.tools?.length) {
    body.tools = opts.tools;
    body.tool_choice = opts.toolChoice ?? "auto";
  }
  if (opts.json) body.response_format = { type: "json_object" };

  const candidates = [baseUrl];
  if (auth && baseUrl.includes("/inference/go")) {
    candidates.push(baseUrl.replace("/inference/go", "/inference"));
  } else if (auth && baseUrl.includes("/inference/openai/v1")) {
    candidates.push(baseUrl.replace("/inference/openai/v1", "/inference/go/openai/v1"));
  }

  try {
    let lastError: Error | null = null;

    for (const candidate of candidates) {
      const res = await fetch(endpoint(candidate, "chat/completions"), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "User-Agent": "job-agent-bot/1.0",
          "x-opencode-session": opts.session ?? "job-agent-bot",
          ...(auth?.orgId ? { "x-org-id": auth.orgId } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const raw = await res.text();
      if (!res.ok) {
        lastError = new Error(`AI API ${res.status}: ${raw.slice(0, 500)}`);
        if (
          (res.status === 401 || res.status === 402 || res.status === 403) &&
          candidate !== candidates[candidates.length - 1]
        ) {
          continue;
        }
        throw lastError;
      }

      let data: {
        choices?: { message?: AssistantMessage }[];
        usage?: CompletionResult["usage"];
      };
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`AI API returned invalid JSON: ${raw.slice(0, 300)}`);
      }

      const message = data.choices?.[0]?.message;
      if (!message) throw new Error("AI API returned no message");
      return { message, usage: data.usage };
    }

    throw lastError ?? new Error("AI request failed");
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`AI request timed out after ${config.opencode.timeoutMs}ms`);
    }
    log.error("ai.request_failed", { error: error instanceof Error ? error.message : String(error) });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function chatText(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; json?: boolean; session?: string; auth?: AiAuth } = {}
): Promise<string> {
  const { message } = await chatCompletion({ messages, ...opts });
  return typeof message.content === "string" ? message.content : "";
}
