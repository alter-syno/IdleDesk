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
import { createAgentSchema } from "@/Lib/Security/Validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  try {
    const agents = await getAgentApi().listAgents(user.id);
    return NextResponse.json(agents, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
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

  const parsed = createAgentSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  try {
    const agent = await getAgentApi().createAgent(user.id, {
      ...parsed.data,
      logoUrl: parsed.data.logoUrl ?? null,
    });
    for (const lim of agent.limits) {
      if (lim.status === "COOLING" && lim.nextResetAt) {
        const resetDate = new Date(lim.nextResetAt);
        const now = new Date();
        const durationMins = Math.max(
          0,
          Math.round((resetDate.getTime() - now.getTime()) / 60_000)
        );
        await recordTimerEvent({
          userId: user.id,
          agentId: agent.id,
          agentName: agent.name,
          presetKey: agent.presetKey,
          limitId: lim.id,
          modelGroup: lim.scope,
          windowType: lim.type,
          eventType: "LIMIT_HIT",
          occurredAt: now,
          nextResetAt: resetDate,
          durationMins,
        });
      }
    }
    return NextResponse.json(agent, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
