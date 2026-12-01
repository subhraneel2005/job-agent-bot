import { randomUUID } from "node:crypto";
import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

export type StoredSession = {
  id: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  orgId?: string;
  orgName?: string;
  email?: string;
  accountId?: string;
  createdAt: number;
};

type Store = Record<string, StoredSession>;

const directory = join(process.cwd(), ".data");
const file = join(directory, "sessions.json");
let cache: Store | null = null;
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function load(): Promise<Store> {
  if (cache) return cache;
  try {
    const raw = await readFile(file, "utf8");
    const parsed = JSON.parse(raw) as Store;
    cache = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

async function persist(store: Store): Promise<void> {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(store, null, 2), { mode: 0o600 });
  await chmod(temporary, 0o600);
  await rename(temporary, file);
  cache = store;
}

export async function createSession(input: Omit<StoredSession, "id" | "createdAt">): Promise<StoredSession> {
  return enqueue(async () => {
    const store = await load();
    const session: StoredSession = { ...input, id: randomUUID(), createdAt: Date.now() };
    store[session.id] = session;
    await persist(store);
    return session;
  });
}

export async function getSession(id: string): Promise<StoredSession | null> {
  const store = await load();
  return store[id] ?? null;
}

export async function updateSession(
  id: string,
  patch: Partial<Omit<StoredSession, "id" | "createdAt">>
): Promise<StoredSession | null> {
  return enqueue(async () => {
    const store = await load();
    const current = store[id];
    if (!current) return null;
    const next = { ...current, ...patch };
    store[id] = next;
    await persist(store);
    return next;
  });
}

export async function deleteSession(id: string): Promise<void> {
  await enqueue(async () => {
    const store = await load();
    if (!store[id]) return;
    delete store[id];
    await persist(store);
  });
}
