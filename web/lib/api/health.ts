import { config } from "./config";
import { db } from "./memory/db";

export type ApiHealth = {
  ok: boolean;
  cloud: boolean;
  model?: string;
  timezone?: string;
};

export function apiHealth(): ApiHealth {
  try {
    db.query("SELECT 1").get();
    return {
      ok: true,
      cloud: Boolean(config.opencode.apiKey),
      model: config.opencode.model,
      timezone: config.timezone,
    };
  } catch {
    return {
      ok: false,
      cloud: Boolean(config.opencode.apiKey),
      model: config.opencode.model,
      timezone: config.timezone,
    };
  }
}
