import { NextResponse, type NextRequest } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { getUserHistoryAnalytics } from "@/Lib/History/Events";
import { errorJson, handleApiError } from "@/Lib/Security/RouteGuard";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }

  const rawDays = request.nextUrl.searchParams.get("days");
  const days: 7 | 30 = rawDays === "7" ? 7 : 30;

  try {
    const prefs = await getAgentApi().getPreferences(user.id);
    const analytics = await getUserHistoryAnalytics(user.id, prefs.timezone || "UTC", days);
    return NextResponse.json(analytics, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
