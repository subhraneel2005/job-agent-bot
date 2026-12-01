import { randomUUID } from "node:crypto";

type Flow = {
  deviceCode: string;
  interval: number;
  expiresAt: number;
};

const globalStore = globalThis as unknown as {
  __jobAgentFlows?: Map<string, Flow>;
};

const flows = (globalStore.__jobAgentFlows ??= new Map<string, Flow>());

function prune() {
  const now = Date.now();
  for (const [id, flow] of flows) {
    if (flow.expiresAt <= now) flows.delete(id);
  }
}

export function createFlow(deviceCode: string, expiresIn: number, interval: number): string {
  prune();
  const id = randomUUID();
  flows.set(id, { deviceCode, interval, expiresAt: Date.now() + expiresIn * 1000 });
  return id;
}

export function getFlow(id: string): Flow | null {
  prune();
  return flows.get(id) ?? null;
}

export function setFlowInterval(id: string, interval: number): void {
  const flow = flows.get(id);
  if (flow) flow.interval = interval;
}

export function deleteFlow(id: string): void {
  flows.delete(id);
}
