import { setFlowCookie } from "@/lib/server/cookies";
import { createFlow } from "@/lib/server/flows";
import { startDeviceFlow } from "@/lib/server/opencode";


export async function POST() {
  try {
    const device = await startDeviceFlow();
    const flowId = createFlow(device.deviceCode, device.expiresIn, device.interval);
    await setFlowCookie(flowId);
    return Response.json({
      userCode: device.userCode,
      verificationUrl: device.verificationUrl,
      interval: device.interval,
      expiresIn: device.expiresIn,
    });
  } catch (error) {
    console.error("opencode start failed", error);
    return Response.json({ error: "Could not start OpenCode sign-in. Try again." }, { status: 502 });
  }
}
