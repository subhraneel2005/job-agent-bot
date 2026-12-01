"use client";

import { useSyncExternalStore } from "react";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
  error?: boolean;
  attachment?: string;
};

export type ChatSession = {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};

export type ChatStore = {
  sessions: ChatSession[];
  activeId: string;
};

const STORAGE_KEY = "job-agent.chat-sessions.v1";
let storageKey = STORAGE_KEY;
const MAX_PINNED = 3;
const MAX_MESSAGES = 200;

export const intro: ChatMessage = {
  id: "intro",
  role: "assistant",
  text: "Tell me the role you want. I can find recently funded startups, draft outreach, and track replies. Type /help for commands.",
};

function messageId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function sessionId() {
  return messageId();
}

function newSession(): ChatSession {
  const now = Date.now();
  return {
    id: sessionId(),
    title: "New chat",
    pinned: false,
    createdAt: now,
    updatedAt: now,
    messages: [{ ...intro }],
  };
}

const DEFAULT_STORE: ChatStore = {
  sessions: [
    {
      id: "default",
      title: "New chat",
      pinned: false,
      createdAt: 0,
      updatedAt: 0,
      messages: [{ ...intro }],
    },
  ],
  activeId: "default",
};

let cache: ChatStore | null = null;
const listeners = new Set<() => void>();
let listening = false;

function sortSessions(sessions: ChatSession[]) {
  return [...sessions].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
  );
}

function isMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.text === "string"
  );
}

function isSession(value: unknown): value is ChatSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.id === "string" &&
    typeof session.title === "string" &&
    typeof session.pinned === "boolean" &&
    Array.isArray(session.messages) &&
    session.messages.every(isMessage)
  );
}

function read(): ChatStore {
  if (typeof window === "undefined") return DEFAULT_STORE;
  if (cache) return cache;

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      cache = DEFAULT_STORE;
      return cache;
    }
    const parsed = JSON.parse(raw) as { sessions?: unknown; activeId?: unknown };
    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions.filter(isSession) : [];
    if (!sessions.length) {
      cache = DEFAULT_STORE;
      return cache;
    }
    const sorted = sortSessions(sessions);
    const activeId =
      typeof parsed.activeId === "string" && sorted.some((s) => s.id === parsed.activeId)
        ? parsed.activeId
        : sorted[0]!.id;
    cache = { sessions: sorted, activeId };
    return cache;
  } catch {
    cache = DEFAULT_STORE;
    return cache;
  }
}

function notify() {
  for (const listener of listeners) listener();
}

function write(store: ChatStore) {
  cache = { ...store, sessions: sortSessions(store.sessions) };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(cache));
  } catch {
    // Storage can be full or unavailable; keep the in-memory copy.
  }
  notify();
}

function onStorage(event: StorageEvent) {
  if (event.key !== storageKey) return;
  cache = null;
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!listening && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    listening = true;
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && listening) {
      window.removeEventListener("storage", onStorage);
      listening = false;
    }
  };
}

function getServerSnapshot(): ChatStore {
  return DEFAULT_STORE;
}

function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean || "New chat";
}

export function createSession(): ChatSession {
  const session = newSession();
  const store = read();
  write({ sessions: [session, ...store.sessions], activeId: session.id });
  return session;
}

export function selectSession(id: string) {
  const store = read();
  if (!store.sessions.some((session) => session.id === id)) return;
  write({ ...store, activeId: id });
}

export function deleteSession(id: string) {
  const store = read();
  const sessions = store.sessions.filter((session) => session.id !== id);
  if (!sessions.length) {
    createSession();
    return;
  }
  write({
    sessions,
    activeId: store.activeId === id ? sortSessions(sessions)[0]!.id : store.activeId,
  });
}

export function togglePin(id: string): { ok: true } | { ok: false; reason: "limit" | "missing" } {
  const store = read();
  const target = store.sessions.find((session) => session.id === id);
  if (!target) return { ok: false, reason: "missing" };
  if (!target.pinned && store.sessions.filter((session) => session.pinned).length >= MAX_PINNED) {
    return { ok: false, reason: "limit" };
  }

  write({
    ...store,
    sessions: store.sessions.map((session) =>
      session.id === id ? { ...session, pinned: !session.pinned } : session
    ),
  });
  return { ok: true };
}

export function appendMessage(id: string, message: ChatMessage) {
  const store = read();
  write({
    ...store,
    sessions: store.sessions.map((session) => {
      if (session.id !== id) return session;
      const messages = [...session.messages, message].slice(-MAX_MESSAGES);
      return {
        ...session,
        messages,
        title:
          session.title === "New chat" && message.role === "user"
            ? titleFrom(message.text)
            : session.title,
        updatedAt: Date.now(),
      };
    }),
  });
}

export function updateMessage(
  id: string,
  messageIdToUpdate: string,
  patch: Partial<ChatMessage>
) {
  const store = read();
  write({
    ...store,
    sessions: store.sessions.map((session) =>
      session.id === id
        ? {
            ...session,
            messages: session.messages.map((message) =>
              message.id === messageIdToUpdate ? { ...message, ...patch } : message
            ),
            updatedAt: Date.now(),
          }
        : session
    ),
  });
}

export function clearSessionMessages(id: string) {
  const store = read();
  write({
    ...store,
    sessions: store.sessions.map((session) =>
      session.id === id
        ? {
            ...session,
            title: "New chat",
            messages: [{ ...intro }],
            updatedAt: Date.now(),
          }
        : session
    ),
  });
}

export function setChatStorageUser(userId: string) {
  const next = `${STORAGE_KEY}:${userId}`;
  if (next !== storageKey) {
    storageKey = next;
    cache = null;
  }
}

export function useChatSessions() {
  const store = useSyncExternalStore(subscribe, read, getServerSnapshot);
  const active =
    store.sessions.find((session) => session.id === store.activeId) ?? store.sessions[0]!;

  return {
    store,
    active,
    createSession,
    selectSession,
    deleteSession,
    togglePin,
    appendMessage,
    updateMessage,
    clearSessionMessages,
    messageId,
  };
}
