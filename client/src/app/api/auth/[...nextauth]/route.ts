import type { NextRequest } from "next/server";
import { handlers } from "@/Lib/Auth/Config";
import { getClientIp } from "@/Lib/Security/Origin";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";

export const GET = handlers.GET;

export async function POST(request: NextRequest) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  if (request.nextUrl.pathname.endsWith("/callback/credentials")) {
    const cloned = request.clone();
    let email = "";
    try {
      const contentType = cloned.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const body = (await cloned.json()) as { email?: unknown };
        if (typeof body.email === "string") {
          email = body.email.trim().toLowerCase();
        }
      } else {
        const form = await cloned.formData();
        const rawEmail = form.get("email");
        if (typeof rawEmail === "string") {
          email = rawEmail.trim().toLowerCase();
        }
      }
    } catch {
      email = "";
    }

    const ip = getClientIp(request);
    const ipLimit = await checkRateLimit(`signin:ip:${ip}`, RATE_LIMIT_POLICIES.signIn);
    if (!ipLimit.allowed) {
      return errorJson(
        429,
        "RATE_LIMITED",
        "Too many sign-in attempts. Try again later.",
        undefined,
        { "Retry-After": String(ipLimit.retryAfterSeconds) }
      );
    }

    if (email) {
      const emailLimit = await checkRateLimit(`signin:email:${email}`, RATE_LIMIT_POLICIES.signIn);
      if (!emailLimit.allowed) {
        return errorJson(
          429,
          "RATE_LIMITED",
          "Too many sign-in attempts. Try again later.",
          undefined,
          { "Retry-After": String(emailLimit.retryAfterSeconds) }
        );
      }
    }
  }

  return handlers.POST(request);
}
