import { clearFlowCookie, getFlowId, setSessionCookie } from "@/lib/server/cookies";
import { deleteFlow, getFlow, setFlowInterval } from "@/lib/server/flows";
import { fetchAccount, pollDeviceToken } from "@/lib/server/opencode";
import { createSession } from "@/lib/server/sessions";


export async function POST() {
  const flowId = await getFlowId();
  if (!flowId) {
    return Response.json({ status: "expired", message: "Sign-in expired. Start again." }, { status: 400 });
  }

  const flow = getFlow(flowId);
  if (!flow) {
    await clearFlowCookie();
    return Response.json({ status: "expired", message: "Sign-in expired. Start again." }, { status: 400 });
  }

  try {
    const result = await pollDeviceToken(flow.deviceCode);
    if (result.status === "pending") {
      return Response.json({ status: "pending", interval: flow.interval });
    }
    if (result.status === "slow_down") {
      const interval = flow.interval + 5;
      setFlowInterval(flowId, interval);
      return Response.json({ status: "pending", interval });
    }

    const account = await fetchAccount(result.token);
    const session = await createSession({
      accessToken: result.token.access_token,
      refreshToken: result.token.refresh_token,
      expiresAt: Date.now() + result.token.expires_in * 1000,
      orgId: account.orgId,
      orgName: account.orgName,
      email: account.email,
      accountId: account.userId,
    });

    await setSessionCookie(session.id);
    await clearFlowCookie();
    deleteFlow(flowId);

    return Response.json({
      status: "connected",
      session: { email: session.email, orgName: session.orgName },
    });
  } catch (error) {
    await clearFlowCookie();
    deleteFlow(flowId);
    console.error("opencode poll failed", error);
    return Response.json(
      { status: "error", message: error instanceof Error ? error.message : "Sign-in failed." },
      { status: 400 }
    );
  }
}
