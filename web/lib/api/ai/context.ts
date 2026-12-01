import { AsyncLocalStorage } from "node:async_hooks";

export type AiAuth = {
  apiKey: string;
  baseUrl?: string;
  orgId?: string;
  model?: string;
};

export const aiAuthStore = new AsyncLocalStorage<AiAuth>();

export function withAiAuth<T>(auth: AiAuth | undefined, fn: () => Promise<T>): Promise<T> {
  return auth ? aiAuthStore.run(auth, fn) : fn();
}
