import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { errorJson, handleApiError } from "@/Lib/Security/RouteGuard";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  try {
    const presets = await getAgentApi().getPresets(user.id);
    return NextResponse.json(presets);
  } catch (error) {
    return handleApiError(error);
  }
}
