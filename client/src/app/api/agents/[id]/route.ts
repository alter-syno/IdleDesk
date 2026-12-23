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
import { updateAgentSchema } from "@/Lib/Security/Validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  const { id } = await context.params;
  try {
    const agent = await getAgentApi().getAgent(user.id, id);
    return NextResponse.json(agent, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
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

  const parsed = updateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const { id } = await context.params;
  try {
    const agent = await getAgentApi().updateAgent(user.id, id, parsed.data);
    return NextResponse.json(agent);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  try {
    const existing = await getAgentApi()
      .getAgent(user.id, id)
      .catch(() => null);
    await getAgentApi().deleteAgent(user.id, id);
    if (existing) {
      const now = new Date();
      for (const lim of existing.limits) {
        if (lim.status === "COOLING") {
          await recordTimerEvent({
            userId: user.id,
            agentId: existing.id,
            agentName: existing.name,
            presetKey: existing.presetKey,
            limitId: lim.id,
            modelGroup: lim.scope,
            windowType: lim.type,
            eventType: "CANCELLED",
            occurredAt: now,
          });
        }
      }
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
