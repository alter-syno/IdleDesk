import { NextResponse } from "next/server";
import { hashPassword } from "@/Lib/Auth/Password";
import { verifyReauth } from "@/Lib/Auth/Reauth";
import { getSessionUser } from "@/Lib/Auth/Session";
import { prisma } from "@/Lib/Database/Prisma";
import { errorJson, requireMutationRateLimit, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { changePasswordSchema } from "@/Lib/Security/Validation";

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

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const reauth = await verifyReauth(user.id, parsed.data.currentPassword);
  if (!reauth.ok) {
    return errorJson(401, "REAUTH_FAILED", reauth.reason ?? "Current password is incorrect");
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      sessionVersion: { increment: 1 },
    },
  });

  return NextResponse.json({ ok: true });
}
