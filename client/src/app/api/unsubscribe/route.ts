import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { errorJson, handleApiError, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { unsubscribeSchema } from "@/Lib/Security/Validation";

export async function POST(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", "Valid token is required");
  }

  try {
    await getAgentApi().unsubscribe(parsed.data.token);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
