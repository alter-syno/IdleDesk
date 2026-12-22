import { NextResponse } from "next/server";
import { AgentApiError } from "@/Lib/Api/AgentApi";
import { verifyOrigin } from "@/Lib/Security/Origin";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";

export function errorJson(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
  headers?: HeadersInit
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(fields ? { fields } : {}),
      },
    },
    { status, headers }
  );
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AgentApiError) {
    return errorJson(error.status, error.code, error.message, error.fields);
  }
  return errorJson(500, "INTERNAL_ERROR", "An unexpected error occurred");
}

export function requireValidOrigin(request: Request): NextResponse | null {
  if (!verifyOrigin(request)) {
    return errorJson(403, "INVALID_ORIGIN", "Origin not allowed");
  }
  return null;
}

export async function requireMutationRateLimit(userId: string): Promise<NextResponse | null> {
  const result = await checkRateLimit(`mut:${userId}`, RATE_LIMIT_POLICIES.mutation);
  if (!result.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many requests. Please try again shortly.",
      undefined,
      { "Retry-After": String(result.retryAfterSeconds) }
    );
  }
  return null;
}
