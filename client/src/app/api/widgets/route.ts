import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { verifyReauth } from "@/Lib/Auth/Reauth";
import { getSessionUser } from "@/Lib/Auth/Session";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { createWidgetSchema } from "@/Lib/Security/Validation";
import { z } from "zod";

const createWidgetBodySchema = createWidgetSchema.extend({
  password: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  try {
    const widgets = await getAgentApi().listWidgets(user.id);
    return NextResponse.json(widgets, {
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

  const parsed = createWidgetBodySchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const reauth = await verifyReauth(user.id, parsed.data.password);
  if (!reauth.ok) {
    return errorJson(401, "REAUTH_FAILED", reauth.reason ?? "Re-authentication failed");
  }

  try {
    const widget = await getAgentApi().createWidget(user.id, { label: parsed.data.label });
    return NextResponse.json(widget, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
