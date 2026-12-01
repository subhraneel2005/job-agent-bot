const server = (process.env.OPENCODE_SERVER ?? "https://opencode.ai/console").replace(/\/+$/, "");
const clientId = "opencode-cli";

export type DeviceFlow = {
  deviceCode: string;
  userCode: string;
  verificationUrl: string;
  expiresIn: number;
  interval: number;
};

type DeviceCodeResponse = {
  device_code: string;
  user_code: string;
  verification_uri_complete: string;
  expires_in: number;
  interval: number;
};

export type Token = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  org_id?: string | null;
};

export type Account = {
  email?: string;
  userId?: string;
  orgId?: string;
  orgName?: string;
};

async function readJson(response: Response): Promise<Record<string, unknown> | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function startDeviceFlow(): Promise<DeviceFlow> {
  const response = await fetch(`${server}/auth/device/code`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "job-agent-web/1.0",
    },
    body: JSON.stringify({ client_id: clientId, supports_org_scope: true }),
    cache: "no-store",
  });
  const data = (await readJson(response)) as DeviceCodeResponse | null;
  if (!response.ok || !data?.device_code) {
    throw new Error(`OpenCode device flow failed (${response.status})`);
  }
  return {
    deviceCode: data.device_code,
    userCode: data.user_code,
    verificationUrl: new URL(data.verification_uri_complete, `${server}/`).toString(),
    expiresIn: data.expires_in,
    interval: data.interval,
  };
}

export async function pollDeviceToken(deviceCode: string): Promise<
  | { status: "pending" }
  | { status: "slow_down" }
  | { status: "connected"; token: Token }
> {
  const response = await fetch(`${server}/auth/device/token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "job-agent-web/1.0",
    },
    body: JSON.stringify({
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      device_code: deviceCode,
      client_id: clientId,
    }),
    cache: "no-store",
  });
  const data = (await readJson(response)) ?? {};
  if (data.error === "authorization_pending") return { status: "pending" };
  if (data.error === "slow_down") return { status: "slow_down" };
  if (!response.ok || data.error || typeof data.access_token !== "string") {
    throw new Error(String(data.error ?? `OpenCode sign-in failed (${response.status})`));
  }
  return { status: "connected", token: data as unknown as Token };
}

export async function refreshToken(refresh: string): Promise<Token> {
  const response = await fetch(`${server}/auth/device/token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "job-agent-web/1.0",
    },
    body: JSON.stringify({
      grant_type: "refresh_token",
      refresh_token: refresh,
      client_id: clientId,
    }),
    cache: "no-store",
  });
  const data = (await readJson(response)) ?? {};
  if (!response.ok || typeof data.access_token !== "string") {
    throw new Error("OpenCode session expired");
  }
  return data as unknown as Token;
}

export async function fetchAccount(token: Token): Promise<Account> {
  const headers = {
    Authorization: `Bearer ${token.access_token}`,
    Accept: "application/json",
    "User-Agent": "job-agent-web/1.0",
  };

  const [userResponse, orgsResponse] = await Promise.allSettled([
    fetch(`${server}/api/user`, { headers, cache: "no-store" }),
    fetch(`${server}/api/orgs`, { headers, cache: "no-store" }),
  ]);

  let email: string | undefined;
  let userId: string | undefined;
  if (userResponse.status === "fulfilled" && userResponse.value.ok) {
    const user = (await readJson(userResponse.value)) as { id?: string; email?: string } | null;
    email = user?.email;
    userId = user?.id;
  }

  let orgId = token.org_id ?? undefined;
  let orgName: string | undefined;
  if (orgsResponse.status === "fulfilled" && orgsResponse.value.ok) {
    const orgs = (await readJson(orgsResponse.value)) as { id: string; name: string }[] | null;
    const selected = orgId ? orgs?.find((org) => org.id === orgId) : orgs?.[0];
    if (selected) {
      orgId = selected.id;
      orgName = selected.name;
    }
  }

  return { email, userId, orgId, orgName };
}
