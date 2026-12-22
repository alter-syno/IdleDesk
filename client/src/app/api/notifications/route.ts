import { NextResponse, type NextRequest } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  try {
    const page = await getAgentApi().listNotifications(user.id, cursor);
    return NextResponse.json(page, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) return originError;

  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }

  const rateError = await requireMutationRateLimit(user.id);
  if (rateError) return rateError;

  try {
    await getAgentApi().clearNotifications(user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
