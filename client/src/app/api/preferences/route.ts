import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { preferencesSchema } from "@/Lib/Security/Validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  try {
    const prefs = await getAgentApi().getPreferences(user.id);
    return NextResponse.json(prefs);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }

  const rateError = await requireMutationRateLimit(user.id);
  if (rateError) {
    return rateError;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  try {
    const prefs = await getAgentApi().updatePreferences(user.id, parsed.data);
    return NextResponse.json(prefs);
  } catch (error) {
    return handleApiError(error);
  }
}
