import { NextResponse } from "next/server";
import { verifyReauth } from "@/Lib/Auth/Reauth";
import { getSessionUser } from "@/Lib/Auth/Session";
import { errorJson, requireMutationRateLimit, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { reauthPasswordSchema } from "@/Lib/Security/Validation";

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
    body = {};
  }

  const parsed = reauthPasswordSchema.safeParse(body);
  const result = await verifyReauth(user.id, parsed.success ? parsed.data.password : undefined);
  if (!result.ok) {
    return errorJson(401, "REAUTH_FAILED", result.reason ?? "Re-authentication failed");
  }

  return NextResponse.json({ ok: true });
}
