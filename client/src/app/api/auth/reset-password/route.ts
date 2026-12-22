import { NextResponse } from "next/server";
import { hashPassword } from "@/Lib/Auth/Password";
import { consumeVerificationToken } from "@/Lib/Auth/Tokens";
import { prisma } from "@/Lib/Database/Prisma";
import { getClientIp } from "@/Lib/Security/Origin";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { resetPasswordSchema } from "@/Lib/Security/Validation";

export async function POST(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  const ip = getClientIp(request);
  const ipRate = await checkRateLimit(`reset-confirm:ip:${ip}`, RATE_LIMIT_POLICIES.passwordReset);
  if (!ipRate.allowed) {
    return errorJson(429, "RATE_LIMITED", "Too many attempts. Please try again later.", undefined, {
      "Retry-After": String(ipRate.retryAfterSeconds),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const email = await consumeVerificationToken(parsed.data.token, "RESET");
  if (!email) {
    return errorJson(400, "INVALID_TOKEN", "This reset link is invalid or expired");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.updateMany({
    where: { email },
    data: {
      passwordHash,
      sessionVersion: { increment: 1 },
      emailVerified: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
