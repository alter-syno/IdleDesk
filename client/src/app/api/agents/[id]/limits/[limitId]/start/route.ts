import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { recordTimerEvent } from "@/Lib/History/Events";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { startLimitSchema } from "@/Lib/Security/Validation";

interface RouteContext {
  params: Promise<{ id: string; limitId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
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

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text);
    }
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = startLimitSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const { id, limitId } = await context.params;
  try {
    const agent = await getAgentApi().startLimit(user.id, id, limitId, parsed.data);
    const lim = agent.limits.find((l) => l.id === limitId);
    if (lim) {
      const occurredAt = parsed.data.startedAt ? new Date(parsed.data.startedAt) : new Date();
      await recordTimerEvent({
        userId: user.id,
        agentId: agent.id,
        agentName: agent.name,
        presetKey: agent.presetKey,
        limitId: lim.id,
        modelGroup: lim.scope,
        windowType: lim.type,
        eventType: "LIMIT_HIT",
        occurredAt,
        nextResetAt: lim.nextResetAt ? new Date(lim.nextResetAt) : null,
        durationMins: lim.windowMinutes ?? 300,
      });
    }
    return NextResponse.json(agent);
  } catch (error) {
    return handleApiError(error);
  }
}
