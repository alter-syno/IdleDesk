import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeVerificationToken } from "@/Lib/Auth/Tokens";
import { prisma } from "@/Lib/Database/Prisma";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";

const verifySchema = z.object({
  token: z.string().min(1, "Verification token is required"),
});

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

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", "Verification token is required");
  }

  const email = await consumeVerificationToken(parsed.data.token, "VERIFY");
  if (!email) {
    return errorJson(400, "INVALID_TOKEN", "This verification link is invalid or expired");
  }

  await prisma.user.updateMany({
    where: { email },
    data: { emailVerified: new Date() },
  });

  return NextResponse.json({ ok: true });
}
