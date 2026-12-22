import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { updateLimitSchema } from "@/Lib/Security/Validation";

interface RouteContext {
  params: Promise<{ id: string; limitId: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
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

  const parsed = updateLimitSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const { id, limitId } = await context.params;
  try {
    const agent = await getAgentApi().updateLimit(user.id, id, limitId, parsed.data);
    return NextResponse.json(agent);
  } catch (error) {
    return handleApiError(error);
  }
}
