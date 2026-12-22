import { NextResponse } from "next/server";
import { createVerificationToken, RESET_TOKEN_TTL_MINUTES } from "@/Lib/Auth/Tokens";
import { prisma } from "@/Lib/Database/Prisma";
import { sendPasswordResetEmail } from "@/Lib/Mail/Brevo";
import { getClientIp } from "@/Lib/Security/Origin";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { forgotPasswordSchema } from "@/Lib/Security/Validation";

const UNIFORM_MESSAGE = "If an account exists for that email, a password reset link has been sent.";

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

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", "Enter a valid email address");
  }

  const ip = getClientIp(request);
  const ipRate = await checkRateLimit(`reset:ip:${ip}`, RATE_LIMIT_POLICIES.passwordReset);
  if (!ipRate.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many reset requests. Please try again later.",
      undefined,
      { "Retry-After": String(ipRate.retryAfterSeconds) }
    );
  }

  const { email } = parsed.data;
  const emailRate = await checkRateLimit(`reset:email:${email}`, RATE_LIMIT_POLICIES.passwordReset);
  if (!emailRate.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many reset requests. Please try again later.",
      undefined,
      { "Retry-After": String(emailRate.retryAfterSeconds) }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { email: true, name: true, username: true },
  });

  if (user) {
    const token = await createVerificationToken(user.email, "RESET", RESET_TOKEN_TTL_MINUTES);
    await sendPasswordResetEmail(user.email, user.name ?? user.username, token).catch(() => {});
  }

  return NextResponse.json({ ok: true, message: UNIFORM_MESSAGE });
}
