import { NextResponse, type NextRequest } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { errorJson, handleApiError } from "@/Lib/Security/RouteGuard";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  try {
    const page = await getAgentApi().listNotifications(user.id, cursor);
    return NextResponse.json(page);
  } catch (error) {
    return handleApiError(error);
  }
}
