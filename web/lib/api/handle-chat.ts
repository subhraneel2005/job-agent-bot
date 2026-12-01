import { config } from "./config";
import { withAiAuth, type AiAuth } from "./ai/context";
import { clearSession, runAgent } from "./agent/loop";
import type { ProgressSink } from "./agent/progress";
import { runDiscovery } from "./discovery/pipeline";
import { digestEntries } from "./discovery/digest";
import { schedulerState } from "./discovery/scheduler";
import { getUserSearchProfile } from "./discovery/profile";
import {
  feedbackCounts,
  finishRun,
  insertRun,
  listFacts,
  listOpportunities,
} from "./memory/db";
import { ingestDocument, memoryStats } from "./memory/rag";
import { newRunId } from "./logger";
import { runtimeMinFit, runtimeTopN } from "./runtime/settings";

class WebProgress implements ProgressSink {
  steps: { id: number; label: string; status: "active" | "done" | "failed"; detail?: string }[] = [];
  notes: string[] = [];
  private nextId = 1;

  addStep(label: string): number {
    const id = this.nextId++;
    this.steps.push({ id, label, status: "active" });
    return id;
  }

  completeStep(id: number, detail?: string) {
    const step = this.steps.find((item) => item.id === id);
    if (!step) return;
    step.status = "done";
    if (detail) step.detail = detail;
  }

  failStep(id: number, detail?: string) {
    const step = this.steps.find((item) => item.id === id);
    if (!step) return;
    step.status = "failed";
    if (detail) step.detail = detail;
  }

  note(text: string) {
    this.notes.push(text);
    if (this.notes.length > 20) this.notes.shift();
  }
}

function itemLine(
  index: number,
  item: { company: string; role: string; url: string },
  score?: number | null,
  note?: string | null
) {
  const lines = [`${index}. ${item.company} — ${item.role}${score ? ` · ${Math.round(score)}/100` : ""}`];
  if (note) lines.push(note);
  lines.push(item.url);
  return lines.join("\n");
}

function commandReply(userId: number, message: string): string | null {
  const command = message.trim().split(/\s+/)[0]?.toLowerCase();
  if (!command?.startsWith("/")) return null;

  if (command === "/help") {
    return [
      "Commands",
      "/discover — find new startups",
      "/jobs — saved opportunities",
      "/profile — what I know about you",
      "/status — agent status",
      "/clear — clear this conversation",
      "",
      "Or just ask in plain English.",
    ].join("\n");
  }

  if (command === "/jobs") {
    const rows = listOpportunities(userId, { limit: 10 });
    if (!rows.length) return "No opportunities yet. Ask me to find recently funded startups.";
    return [
      "Opportunities",
      ...rows.map((row, index) =>
        itemLine(index + 1, row, row.score, row.funding_event ?? row.why)
      ),
    ].join("\n\n");
  }

  if (command === "/profile") {
    const profile = getUserSearchProfile(userId);
    const facts = listFacts(userId).slice(0, 8);
    return [
      "Profile",
      profile.summary || "Nothing learned yet.",
      "",
      "Facts",
      ...(facts.length ? facts.map((fact) => `- [${fact.kind}] ${fact.key}: ${fact.value}`) : ["- none"]),
    ].join("\n");
  }

  if (command === "/status") {
    const state = schedulerState();
    const stats = memoryStats(userId);
    const feedback = feedbackCounts(userId);
    return [
      "Status",
      `Schedule: ${state.cron} ${state.timezone} · ${state.paused ? "paused" : "active"}`,
      `Memory: ${stats.chunks} chunks`,
      `Feedback: up ${feedback.up} · down ${feedback.down}`,
      `Model: ${config.opencode.model}`,
    ].join("\n");
  }

  if (command === "/clear") {
    clearSession(userId);
    return "Conversation cleared. Memory is untouched.";
  }

  return "Unknown command. Use /help.";
}

export async function handleWebChat(body: {
  userId: number;
  message: string;
  sessionId: string;
  history?: { role: "user" | "assistant"; content: string }[];
  attachment?: { filename: string; text: string };
  auth?: { accessToken?: string; orgId?: string };
}) {
  const reporter = new WebProgress();
  const runId = newRunId();
  const sessionKey = `web:${body.sessionId}`;
  insertRun(runId, body.userId, "web");

  const auth: AiAuth | undefined = body.auth?.accessToken
    ? {
        apiKey: body.auth.accessToken,
        baseUrl: process.env.OPENCODE_WEB_BASE_URL ?? "https://opencode.ai/inference/go/openai/v1",
        orgId: body.auth.orgId,
        model: process.env.OPENCODE_WEB_MODEL ?? config.opencode.model,
      }
    : undefined;

  const command = body.message.trim().split(/\s+/)[0]?.toLowerCase();
  if (command === "/clear" && !body.attachment) {
    clearSession(sessionKey);
    finishRun(runId, "ok", "clear");
    return { reply: "Conversation cleared. Memory is untouched.", steps: reporter.steps };
  }
  if (command === "/discover" && !body.attachment) {
    const result = await withAiAuth(auth, () => runDiscovery({ chatId: body.userId, reporter }));
    const top = digestEntries(result.scored, runtimeMinFit(), runtimeTopN());
    const reply = top.length
      ? [
          `Found ${result.inserted} new opportunities. Top matches:`,
          "",
          ...top.map((entry, index) =>
            itemLine(index + 1, entry.opportunity, entry.score, entry.rationale)
          ),
        ].join("\n\n")
      : "No fresh matches right now.";
    finishRun(runId, "ok", `${result.inserted} new`);
    return { reply, steps: reporter.steps };
  }

  const direct = body.attachment ? null : commandReply(body.userId, body.message);
  if (direct) {
    finishRun(runId, "ok", "command");
    return { reply: direct, steps: reporter.steps };
  }

  if (body.attachment) {
    ingestDocument(body.userId, body.attachment.filename, null, body.attachment.text);
  }

  const text = body.attachment
    ? [
        body.message || "Add this document to my memory and update my profile with the key facts.",
        `Attached document: ${body.attachment.filename}`,
        body.attachment.text,
        "Extract the durable facts and update my profile and memory.",
      ].join("\n\n")
    : body.message;

  const reply = await withAiAuth(auth, () =>
    runAgent({
      chatId: body.userId,
      text,
      reporter,
      runId,
      surface: "web",
      sessionKey,
      history: body.history,
    })
  );

  finishRun(runId, "ok", `${reply.length} chars`);
  return { reply, steps: reporter.steps };
}
